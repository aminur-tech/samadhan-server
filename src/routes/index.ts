import { Router } from "express";
import consultationsRoutes from "./consultations.routes";
import crisisRoutes from "./crisis.routes";
import decisionsRoutes from "./decisions.routes";
import expertsRoutes from "./experts.routes";
import legalRoutes from "./legal.routes";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

router.use("/decisions", decisionsRoutes);
router.use("/legal-cases", legalRoutes);
router.use("/crisis", crisisRoutes);
router.use("/experts", expertsRoutes);
router.use("/consultations", consultationsRoutes);

export default router;
