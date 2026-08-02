import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/auth.middleware"; // Auth guard
import { ResumeController } from "./resume.controller";

const router = Router();
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

const controller = new ResumeController();

router.use(requireAuth);

router.post("/match", upload.single("file"), controller.matchResume);
router.post("/generate-pdf", controller.generatePdf);
router.post("/preview", controller.generatePreview);
router.post("/cover-letter", controller.generateCoverLetter);
router.post("/optimize", controller.optimizeResume);
router.post("/apply", controller.applyForJob);
router.get("/history", controller.getHistory);
router.get("/history/:id", controller.getHistoryById);

export default router;