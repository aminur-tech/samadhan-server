import { Router } from "express";
import * as expertsController from "../controllers/experts.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/requireRole.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createExpertProfileSchema } from "../schemas/consultation.schema";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Public: browse verified experts (still requires auth in this design;
// switch to a public route if a logged-out browse experience is needed)
router.get("/", requireAuth, asyncHandler(expertsController.list));

// Only an authenticated user upgrading to an EXPERT role (admin-approved
// elsewhere) can create/update their own expert profile
router.post(
  "/me",
  requireAuth as any,
  requireRole("EXPERT", "ADMIN") as any,
  validateBody(createExpertProfileSchema),
  asyncHandler(expertsController.createProfile)
);

export default router;
