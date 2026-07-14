import { Router } from "express";
import * as crisisController from "../controllers/crisis.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createCrisisReportSchema, resolveCrisisReportSchema } from "../schemas/crisis.schema";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.post("/", validateBody(createCrisisReportSchema), asyncHandler(crisisController.create));
router.get("/", asyncHandler(crisisController.list));
router.get("/:id", asyncHandler(crisisController.getById));
router.patch(
  "/:id/resolve",
  validateBody(resolveCrisisReportSchema),
  asyncHandler(crisisController.resolve)
);

export default router;
