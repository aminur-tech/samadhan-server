import { Prisma } from "@prisma/client";
import { NextFunction, Request, Response } from "express";

type Role = Prisma.$Enums.Role;

/**
 * Route-level role guard. Must run after requireAuth.
 * Usage: router.post('/admin-only', requireAuth, requireRole('ADMIN'), handler)
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    next();
  };
}
