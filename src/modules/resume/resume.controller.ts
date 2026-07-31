import { Request, Response } from "express";
import { ResumeService } from "./resume.service";
import { GeneratePdfRequestSchema } from "./resume.schema";


export class ResumeController {
  private resumeService = new ResumeService();

  matchResume = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: { message: "Unauthorized access" } });
        return;
      }

      const { jobDescription } = req.body;
      const file = req.file;
      const resumeText = req.body.resumeText;

      const result = await this.resumeService.processMatch({
        userId,
        jobDescription,
        file,
        resumeText
      });

      res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: { message: error.message || "Resume analysis failed" }
      });
    }
  };

  generatePdf = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: { message: "Unauthorized access" } });
        return;
      }

      const parseResult = GeneratePdfRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: { message: "Invalid request payload", details: parseResult.error.format() }
        });
        return;
      }

      const { analysisId } = parseResult.data;
      const result = await this.resumeService.generatePdfForAnalysis(userId, analysisId);

      res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      if (error.message === "LATEX_COMPILATION_FAILED") {
        res.status(422).json({
          success: false,
          error: {
            code: "LATEX_COMPILATION_FAILED",
            message: "Unable to compile the resume PDF. Please check structural formatting."
          }
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: { message: error.message || "PDF generation service encountered an error" }
      });
    }
  };

  getHistory = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id;
      const history = await this.resumeService.getUserHistory(userId);
      const stats = await this.resumeService.getUserStats(userId);

      res.status(200).json({ success: true, data: { history, stats } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: "Failed to retrieve history" } });
    }
  };

  getHistoryById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id;
      const { id } = req.params;
      const record = await this.resumeService.getAnalysisById(userId, id);

      if (!record) {
        res.status(404).json({ success: false, error: { message: "Resume analysis record not found" } });
        return;
      }

      res.status(200).json({ success: true, data: record });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: "Failed to fetch record" } });
    }
  };
}