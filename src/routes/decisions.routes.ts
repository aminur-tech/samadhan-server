import { Router } from "express";
import * as decisionsController from "../controllers/decisions.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createDecisionSchema } from "../schemas/decision.schema";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.post("/", validateBody(createDecisionSchema), asyncHandler(decisionsController.create));
router.get("/", asyncHandler(decisionsController.list));
router.get("/:id", asyncHandler(decisionsController.getById));

export default router;
