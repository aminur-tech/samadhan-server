import { prisma } from "../lib/prisma";


export class AuthService {
  static async syncProfile(authUserId: string, name?: string) {
    return await prisma.profile.upsert({
      where: { authUserId },
      update: {
        fullName: name || undefined,
      },
      create: {
        authUserId,
        fullName: name || "",
      },
    });
  }

  static async getProfileByAuthId(authUserId: string) {
    return await prisma.profile.findUnique({
      where: { authUserId },
    });
  }
}