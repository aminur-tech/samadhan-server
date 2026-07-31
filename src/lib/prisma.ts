import { PrismaClient } from "@prisma/client";
import { env } from "../config/env";

// Prevent multiple PrismaClient instances during dev hot-reload (tsx watch).
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

const prismaUrl = new URL(env.DATABASE_URL);
prismaUrl.searchParams.set("pgbouncer", "true");

export const prisma =
  global.__prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: prismaUrl.toString(),
      },
    },
    log: env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["warn", "error"],
  });

if (env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}
