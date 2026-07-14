import { Router } from "express";
import * as legalController from "../controllers/legal.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createLegalCaseSchema } from "../schemas/legal.schema";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.post("/", validateBody(createLegalCaseSchema), asyncHandler(legalController.create));
router.get("/", asyncHandler(legalController.list));
router.get("/:id", asyncHandler(legalController.getById));

export default router;
