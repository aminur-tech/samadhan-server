import { prisma } from "../lib/prisma";
import { CreateLegalCaseInput } from "../schemas/legal.schema";
import { generateLegalSteps } from "./gemini.service";

export async function createLegalCase(userId: string, input: CreateLegalCaseInput) {
  const generatedSteps = await generateLegalSteps(
    input.caseType,
    input.description,
    input.language
  );

  return prisma.legalCase.create({
    data: {
      userId,
      caseType: input.caseType,
      description: input.description,
      generatedSteps,
      status: "open",
    },
  });
}

export async function listLegalCases(userId: string) {
  return prisma.legalCase.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getLegalCaseById(userId: string, id: string) {
  return prisma.legalCase.findFirst({
    where: { id, userId },
  });
}
