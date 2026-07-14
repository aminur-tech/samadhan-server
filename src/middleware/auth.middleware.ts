import { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { supabaseAdmin } from "../lib/supabase";

/**
 * Verifies the Bearer JWT issued by Supabase Auth, resolves the
 * corresponding internal Profile row, and attaches { id, authUserId, role }
 * to req.user.
 *
 * Per §7: because Prisma connects with a privileged Postgres role (bypassing
 * RLS in practice), this middleware plus per-query `where: { userId: req.user.id }`
 * filtering in controllers/services IS the authorization boundary. There is
 * no database-level safety net.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Missing or malformed Authorization header" });
      return;
    }

    const token = authHeader.slice("Bearer ".length);

    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !data.user) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }

    const authUserId = data.user.id;

    // Auto-provision a Profile on first sign-in so downstream code can
    // always assume req.user.id refers to an existing Profile row.
    const profile = await prisma.profile.upsert({
      where: { authUserId },
      update: {},
      create: {
        authUserId,
        fullName: (data.user.user_metadata?.full_name as string | undefined) ?? null,
      },
    });

    req.user = {
      id: profile.id,
      authUserId,
      role: profile.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}
