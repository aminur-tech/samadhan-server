import { Router } from "express";
import authRoutes from "./auth.routes";
import consultationsRoutes from "./consultations.routes";
import crisisRoutes from "./crisis.routes";
import decisionsRoutes from "./decisions.routes";
import expertsRoutes from "./experts.routes";
import legalRoutes from "./legal.routes";
import resumeRouter from "../modules/resume/resume.routes";


const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

router.use("/auth", authRoutes);
router.use("/decisions", decisionsRoutes);
router.use("/legal-cases", legalRoutes);
router.use("/crisis", crisisRoutes);
router.use("/experts", expertsRoutes);
router.use("/consultations", consultationsRoutes);
router.use("/resume", resumeRouter);



export default router;
