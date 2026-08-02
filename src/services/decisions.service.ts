import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { CreateDecisionInput } from "../schemas/decision.schema";
import { generateDecisionAnalysis } from "./gemini.service";

export async function createDecision(userId: string, input: CreateDecisionInput) {
  const aiResult = await generateDecisionAnalysis(
    input.problemStatement,
    input.options,
    input.language
  );

  return prisma.decision.create({
    data: {
      userId,
      problemStatement: input.problemStatement,
      options: input.options,
      aiResult: JSON.parse(JSON.stringify(aiResult)) as unknown as Prisma.InputJsonValue,
      status: "completed",
    },
  });
}

export async function listDecisions(userId: string) {
  return prisma.decision.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDecisionById(userId: string, id: string) {
  return prisma.decision.findFirst({
    where: { id, userId }, // §7: always scope by req.user.id, no DB-level safety net
  });
}
