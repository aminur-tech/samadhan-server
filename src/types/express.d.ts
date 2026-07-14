import { Prisma } from "@prisma/client";

export interface AuthenticatedUser {
  id: string; // Profile.id (internal)
  authUserId: string; // Supabase auth.users.id
  role: Prisma.$Enums.Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
