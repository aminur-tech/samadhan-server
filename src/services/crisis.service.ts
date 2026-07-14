import { prisma } from "../lib/prisma";
import { CreateCrisisReportInput } from "../schemas/crisis.schema";
import { generateCrisisChecklist } from "./gemini.service";

export async function createCrisisReport(userId: string, input: CreateCrisisReportInput) {
  const actionChecklist = await generateCrisisChecklist(
    input.category,
    input.description,
    input.language
  );

  return prisma.crisisReport.create({
    data: {
      userId,
      category: input.category,
      description: input.description,
      actionChecklist,
      resolved: false,
    },
  });
}

export async function listCrisisReports(userId: string) {
  return prisma.crisisReport.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCrisisReportById(userId: string, id: string) {
  return prisma.crisisReport.findFirst({
    where: { id, userId },
  });
}

export async function resolveCrisisReport(userId: string, id: string, resolved: boolean) {
  // scoped update: findFirst first so we never leak a 404 vs 403 distinction
  // and never allow updating another user's report
  const existing = await prisma.crisisReport.findFirst({ where: { id, userId } });
  if (!existing) return null;

  return prisma.crisisReport.update({
    where: { id },
    data: { resolved },
  });
}
