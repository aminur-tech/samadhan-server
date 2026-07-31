import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "./auth.middleware";

type Role = "USER" | "EXPERT" | "ADMIN";

/**
 * Route-level role guard. Must run after requireAuth.
 * Usage: router.post('/admin', requireAuth, requireRole('ADMIN'), handler)
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    next();
  };
}
