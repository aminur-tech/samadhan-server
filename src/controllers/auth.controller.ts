import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { AuthService } from "../services/auth.service";


export class AuthController {
  static async sync(req: AuthenticatedRequest, res: Response) {
    const authUserId = req.user.authUserId;
    const { name } = req.body;

    const profile = await AuthService.syncProfile(authUserId, name);

    return res.status(200).json({
      id: profile.id,
      name: profile.fullName,
      email: req.user.email,
      role: profile.role,
    });
  }

  static async getMe(req: AuthenticatedRequest, res: Response) {
    const authUserId = req.user.authUserId;

    const profile = await AuthService.getProfileByAuthId(authUserId);

    if (!profile) {
      throw new AppError("Profile not found", 404);
    }

    return res.status(200).json({
      id: profile.id,
      name: profile.fullName,
      email: req.user.email,
      role: profile.role,
    });
  }
}