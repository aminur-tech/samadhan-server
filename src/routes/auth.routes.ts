import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.post("/sync", requireAuth, asyncHandler(AuthController.sync));
router.get("/me", requireAuth, asyncHandler(AuthController.getMe));

export default router;