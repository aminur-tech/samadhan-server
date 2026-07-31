import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import { Pool } from "pg";

import { supabaseAdmin } from "../lib/supabase";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";

// The Prisma Client's generated types are not consistently resolved in all environments.
// To make this critical middleware more robust, we define the Profile type manually
// based on the database schema. This avoids a direct dependency on the generated client.
type Profile = {
  id: string;
  authUserId: string;
  fullName: string | null;
  role: "USER" | "EXPERT" | "ADMIN";
  phone: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Create a new PostgreSQL connection pool using the 'pg' library.
// This is used for a specific raw query to work around a known, persistent issue
// with Prisma's query engine and connection poolers like PgBouncer (used by Supabase).
// All other database queries in the application should continue to use the Prisma client.
const pgPool = new Pool({ connectionString: env.DATABASE_URL });

export type AuthenticatedUser = {
  id: string; // Profile ID from our database
  authUserId: string; // User ID from Supabase Auth
  role: "USER" | "EXPERT" | "ADMIN";
  email?: string;
};

/**
 * Extends the Express Request object with a user property.
 * This user object is attached by the requireAuth middleware.
 */
export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing or invalid token" });
    }

    const token = authHeader.split(" ")[1];

    // Verify user JWT with Supabase Admin client
    const {
      data: { user: authUser },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !authUser) {
      return res.status(401).json({ message: "Unauthorized token" });
    }

    // On-demand profile creation: every authenticated user must have a profile.
    // This simplifies logic in all other parts of the app.
    // We use raw SQL here to work around a known issue with Prisma and connection
    // poolers like PgBouncer (used by Supabase) where the default query builder's
    // prepared statements can cause "prepared statement already exists" errors.
    const fullName = authUser.user_metadata?.fullName || authUser.email?.split("@")[0] || "";

    // This single atomic query attempts to insert a new profile. If one already
    // exists for the authUserId (ON CONFLICT), it performs a no-op update
    // which allows the RETURNING clause to return the existing profile's data.
    // This avoids a separate SELECT call and is more resilient in this environment.
    // We use the 'pg' library directly here to bypass the Prisma query engine,
    // which was causing the "prepared statement already exists" error.
    const query = `
      INSERT INTO "Profile" (id, "authUserId", "fullName", "updatedAt")
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT ("authUserId") DO UPDATE SET "updatedAt" = NOW()
      RETURNING id, "authUserId", "fullName", role, phone, "createdAt", "updatedAt";
    `;
    const values = [randomUUID(), authUser.id, fullName];
    const { rows } = await pgPool.query(query, values);
    const profiles = rows as Profile[];

    if (profiles.length === 0) {
      // This case should be virtually unreachable due to the logic above.
      return res.status(500).json({ message: "Failed to find or create user profile." });
    }
    const profile = profiles[0];

    (req as AuthenticatedRequest).user = {
      id: profile.id,
      authUserId: authUser.id,
      email: authUser.email,
      role: profile.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};