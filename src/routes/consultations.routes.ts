import { Router } from "express";
import * as consultationsController from "../controllers/consultations.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import {
  createConsultationSchema,
  updateConsultationStatusSchema,
} from "../schemas/consultation.schema";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.post(
  "/",
  validateBody(createConsultationSchema),
  asyncHandler(consultationsController.create)
);
router.get("/", asyncHandler(consultationsController.list));
router.patch(
  "/:id/status",
  validateBody(updateConsultationStatusSchema),
  asyncHandler(consultationsController.updateStatus)
);

export default router;
