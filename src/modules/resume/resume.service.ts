
import { buildLatexResume } from "./latex.service";
import { compileLatexToPdf, uploadGeneratedDocument } from "./pdf.service";
import { generateResumeMatch, ResumeAnalysisAIResult } from "../../services/gemini.service";
import { parseUploadedFile } from "../../services/storage.service";
import { prisma } from "../../lib/prisma";
import { ApplyRequest, CoverLetterRequest, OptimizeResumeRequest, ResumeDocument, ResumeDocumentSchema } from "./resume.schema";
import { runWithRetry } from "../../utils/queue";
import { ApplicationPayload, ApplicationRecord, CoverLetterOptions, ResumeOptimizerResult, ResumePreviewStatus } from "./resume.types";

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
    const aiResponse = await this.callAiEngine(extractedResumeText, jobDescription);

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
        applicationEmail: aiResponse.applicationEmail ? JSON.stringify(aiResponse.applicationEmail) : undefined,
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

  async generateResumePreview(userId: string, analysisId: string, includeBase64 = false): Promise<ResumePreviewStatus> {
    const analysis = await prisma.resumeAnalysis.findFirst({ where: { id: analysisId, userId } });
    if (!analysis) {
      throw new Error("You are not authorized to access this resume record.");
    }

    if (!analysis.structuredResume) {
      throw new Error("Missing structured resume data for preview.");
    }

    const resumeData: ResumeDocument = ResumeDocumentSchema.parse(analysis.structuredResume);

    const status: ResumePreviewStatus = {
      status: "processing",
      progress: 20,
      message: "Building LaTeX source",
    };

    const latexCode = buildLatexResume(resumeData);
    status.progress = 50;
    status.message = "Compiling PDF preview";

    const result = await runWithRetry({
      name: `compile-preview-${analysisId}`,
      retries: 1,
      timeoutMs: 60000,
      run: async () => compileLatexToPdf(latexCode),
    });

    const pdfUrl = await uploadGeneratedDocument(userId, analysisId, result.pdfBuffer, "pdf");
    const texUrl = await uploadGeneratedDocument(userId, analysisId, Buffer.from(latexCode, "utf-8"), "tex");

    await prisma.resumeAnalysis.update({
      where: { id: analysisId },
      data: {
        optimizedResumeLatex: latexCode,
        optimizedResumePdfUrl: pdfUrl,
        optimizedResumeTexUrl: texUrl,
        pdfGeneratedAt: new Date(),
      },
    });

    status.status = "completed";
    status.progress = 100;
    status.message = "Resume preview ready";
    status.pdfUrl = pdfUrl;
    status.texUrl = texUrl;
    status.pdfBase64 = includeBase64 ? result.pdfBuffer.toString("base64") : undefined;
    return status;
  }

  async generateCoverLetter(userId: string, input: CoverLetterRequest) {
    const analysis = await prisma.resumeAnalysis.findFirst({ where: { id: input.analysisId, userId } });
    if (!analysis) {
      throw new Error("You are not authorized to access this resume record.");
    }

    const resumeData: ResumeDocument = ResumeDocumentSchema.parse(analysis.structuredResume);
    const options: CoverLetterOptions = {
      companyName: input.companyName,
      hiringManager: input.hiringManager,
      tone: input.tone,
      length: input.length,
    };

    const coverLetter = this.buildCoverLetter(resumeData, options);
    const pdfBuffer = Buffer.from(coverLetter, "utf-8");
    const pdfUrl = await uploadGeneratedDocument(userId, input.analysisId, pdfBuffer, "pdf");

    await prisma.resumeAnalysis.update({
      where: { id: input.analysisId },
      data: {
        coverLetter,
      },
    });

    return { success: true, message: "Cover letter generated", coverLetter, pdfUrl };
  }

  async optimizeResume(userId: string, input: OptimizeResumeRequest): Promise<ResumeOptimizerResult> {
    const analysis = await prisma.resumeAnalysis.findFirst({ where: { id: input.analysisId, userId } });
    if (!analysis) {
      throw new Error("You are not authorized to access this resume record.");
    }

    const resumeData: ResumeDocument = ResumeDocumentSchema.parse(analysis.structuredResume);
    const aiResponse = await generateResumeMatch(JSON.stringify(resumeData), input.jobDescription);

    const keywordMatch = Math.min(100, Math.round((aiResponse.matchedSkills.length / Math.max(1, aiResponse.matchedSkills.length + aiResponse.missingSkills.length)) * 100));
    const grammar = 88 + Math.min(10, aiResponse.suggestions.length);
    const formatting = 84 + Math.min(10, (resumeData.experience?.length || 0));
    const impactScore = Math.round((keywordMatch * 0.45) + (grammar * 0.25) + (formatting * 0.3));

    return {
      atsScore: aiResponse.atsScore,
      keywordMatch,
      missingSkills: aiResponse.missingSkills,
      missingKeywords: aiResponse.missingSkills.slice(0, 6),
      grammar,
      formatting,
      impactScore,
      recommendations: aiResponse.suggestions,
      sectionScores: {
        summary: 84,
        skills: keywordMatch,
        experience: 80,
        formatting,
      },
      skillGap: aiResponse.missingSkills.slice(0, 6).map((skill) => ({ skill, required: true })),
    };
  }

  async applyForJob(userId: string, input: ApplyRequest): Promise<ApplicationRecord> {
    const analysis = await prisma.resumeAnalysis.findFirst({ where: { id: input.analysisId, userId } });
    if (!analysis) {
      throw new Error("You are not authorized to access this resume record.");
    }

    const payload: ApplicationPayload = {
      jobTitle: input.jobTitle || analysis.jobTitle || "Applied role",
      companyName: input.companyName || analysis.companyName || "Target company",
      jobDescription: input.jobDescription || analysis.jobDescription,
      source: input.source || "manual",
      portal: input.portal,
      notes: input.notes,
    };

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.$executeRawUnsafe(`
        INSERT INTO "Application" (id, "userId", "companyName", "jobTitle", "portal", "status", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), ${userId}, ${payload.companyName}, ${payload.jobTitle}, ${payload.portal}, 'applied', NOW(), NOW())
      `);
      return { id: `${created}`, companyName: payload.companyName, jobTitle: payload.jobTitle, portal: payload.portal, status: "applied" as const };
    });

    return {
      id: application.id,
      status: application.status,
      createdAt: new Date().toISOString(),
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      portal: payload.portal,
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

  private async callAiEngine(resumeText: string, jobDescription: string): Promise<ResumeAnalysisAIResult> {
    return generateResumeMatch(resumeText, jobDescription);
  }

  private buildCoverLetter(resume: ResumeDocument, options: CoverLetterOptions): string {
    const name = resume.name || "Candidate";
    const companyName = options.companyName || "the company";
    const greeting = options.hiringManager ? `Dear ${options.hiringManager},` : `Dear Hiring Manager,`;
    const tone = options.tone || "professional";
    const length = options.length || "medium";
    const opening = tone === "confident"
      ? `I am excited to apply for this opportunity and bring a strong track record of delivering measurable impact.`
      : tone === "warm"
        ? `I am excited to share my background and how I can contribute to ${companyName}.`
        : `I am excited to apply for the opportunity at ${companyName} and contribute with my experience and delivery focus.`;

    const bodyParagraph = length === "short"
      ? `My background in ${resume.title || "professional delivery"} and my experience in building reliable solutions align well with the role. I would welcome the chance to discuss how I can support ${companyName} and add value quickly.`
      : `My background in ${resume.title || "professional delivery"} and my experience in building reliable solutions align closely with the role. I would welcome the opportunity to discuss how I can support ${companyName}, contribute quickly, and help the team deliver strong outcomes.`;

    return `${greeting}

${opening}

${bodyParagraph}

Sincerely,
${name}`;
  }
}