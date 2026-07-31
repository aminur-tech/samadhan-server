
import { buildLatexResume } from "./latex.service";
import { compileLatexToPdf, uploadGeneratedDocument } from "./pdf.service";
import { generateResumeMatch, ResumeAnalysisAIResult } from "../../services/gemini.service";
import { parseUploadedFile } from "../../services/storage.service";
import { prisma } from "../../lib/prisma";
import { ResumeDocument, ResumeDocumentSchema } from "./resume.schema";

export class ResumeService {
  async processMatch(params: {
    userId: string;
    jobDescription: string;
    file?: Express.Multer.File;
    resumeText?: string;
  }) {
    const { userId, jobDescription, file, resumeText } = params;
    const extractedResumeText = file ? await parseUploadedFile(file) : (resumeText || "");

    // 1. Send request to AI Service (OpenAI / Claude / Custom LLM API)
    // Assume `callLlmJson` makes the structured completion request
    const aiResponse = await this.callAiEngine(extractedResumeText, jobDescription, "en");

    // 2. Validate Structured Candidate Output
    const validatedDocument = ResumeDocumentSchema.parse(aiResponse.structuredResume);

    // 3. Save to Database
    const record = await prisma.resumeAnalysis.create({
      data: {
        userId,
        jobDescription,
        companyName: aiResponse.companyName || "Target Company",
        jobTitle: aiResponse.jobTitle || "Target Role",
        recruiterEmail: aiResponse.recruiterEmail,
        atsScore: aiResponse.atsScore || 0,
        matchedSkills: aiResponse.matchedSkills || [],
        missingSkills: aiResponse.missingSkills || [],
        suggestions: aiResponse.suggestions || [],
        originalResumeText: extractedResumeText,
        structuredResume: validatedDocument,
        updatedResumeText: JSON.stringify(validatedDocument, null, 2),
        coverLetter: aiResponse.coverLetter,
        applicationEmail: JSON.stringify(aiResponse.applicationEmail || {}),
      }
    });

    return record;
  }

  async generatePdfForAnalysis(userId: string, analysisId: string) {
    // Authenticated Ownership Guard
    const analysis = await prisma.resumeAnalysis.findFirst({
      where: { id: analysisId, userId }
    });

    if (!analysis) {
      throw new Error("You are not authorized to access this resume record.");
    }

    if (!analysis.structuredResume) {
      throw new Error("Missing structured resume data for compilation.");
    }

    // 1. Validate structured data from DB
    const resumeData: ResumeDocument = ResumeDocumentSchema.parse(analysis.structuredResume);

    // 2. Build LaTeX document deterministically
    const latexCode = buildLatexResume(resumeData);

    // 3. Compile LaTeX code to PDF
    const { pdfBuffer } = await compileLatexToPdf(latexCode);

    // 4. Upload PDF and TEX source to cloud storage
    const pdfUrl = await uploadGeneratedDocument(userId, analysisId, pdfBuffer, "pdf");
    const texBuffer = Buffer.from(latexCode, "utf-8");
    const texUrl = await uploadGeneratedDocument(userId, analysisId, texBuffer, "tex");

    // 5. Update Database Record
    const updated = await prisma.resumeAnalysis.update({
      where: { id: analysisId },
      data: {
        optimizedResumeLatex: latexCode,
        optimizedResumePdfUrl: pdfUrl,
        optimizedResumeTexUrl: texUrl,
        pdfGeneratedAt: new Date()
      }
    });

    const safeName = (resumeData.name || "Resume").replace(/[^a-zA-Z0-9]/g, "_");
    const safeTitle = (analysis.jobTitle || "Optimized").replace(/[^a-zA-Z0-9]/g, "_");

    return {
      analysisId: updated.id,
      pdfUrl,
      texUrl,
      latex: latexCode,
      filename: `${safeName}_${safeTitle}_Resume.pdf`
    };
  }

  async getUserHistory(userId: string) {
    return prisma.resumeAnalysis.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        companyName: true,
        jobTitle: true,
        atsScore: true,
        createdAt: true,
        optimizedResumePdfUrl: true,
        coverLetter: true,
        applicationEmail: true
      }
    });
  }

  async getUserStats(userId: string) {
    const aggregate = await prisma.resumeAnalysis.aggregate({
      where: { userId },
      _count: { id: true },
      _avg: { atsScore: true },
      _max: { atsScore: true }
    });

    return {
      totalAnalyzed: aggregate._count.id || 0,
      avgAtsScore: Math.round(aggregate._avg.atsScore || 0),
      bestAtsScore: aggregate._max.atsScore || 0
    };
  }

  async getAnalysisById(userId: string, id: string) {
    return prisma.resumeAnalysis.findFirst({
      where: { id, userId }
    });
  }

  private async callAiEngine(resumeText: string, jobDescription: string, language: string): Promise<ResumeAnalysisAIResult> {
    return generateResumeMatch(resumeText, jobDescription, language);
  }
}