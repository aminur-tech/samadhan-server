import { CrisisChecklistItem, generateCrisisChecklist } from "./gemini.service";
import { prisma } from "../lib/prisma";

// Reliable fallbacks when Gemini is experiencing 503 high demand spikes
const FALLBACK_CHECKLISTS: Record<string, string[]> = {
  medical: [
    "Call emergency services (999 or 911) immediately.",
    "Do not move the injured person unless they are in immediate physical danger.",
    "Keep the person warm, calm, and monitor breathing.",
  ],
  cybercrime: [
    "Immediately change passwords for affected accounts.",
    "Enable Two-Factor Authentication (2FA) across bank and email accounts.",
    "Take screenshots and log timestamps of suspicious transactions or messages.",
  ],
  financial_fraud: [
    "Contact your bank/card issuer instantly to freeze accounts.",
    "Report the transaction to local law enforcement or cyber monitoring units.",
    "Gather transaction IDs, receipts, and communication logs.",
  ],
};

export async function createCrisisReport(
  userId: string,
  input: { category: string; description: string; language?: string }
) {
  let actionChecklist: string[] = FALLBACK_CHECKLISTS[input.category] || [
    "Ensure immediate physical safety.",
    "Contact local emergency authorities if required.",
    "Document details of the incident.",
  ];

  try {
    // Attempt Gemini call
    const aiResponse = await generateCrisisChecklist(
      input.category,
      input.description,
      input.language || "en"
    );

    if (aiResponse?.checklist && Array.isArray(aiResponse.checklist)) {
      actionChecklist = aiResponse.checklist.map(
        (item: CrisisChecklistItem) => item.action,
      );
    }
  } catch (error) {
    // Graceful degradation: Log AI outage and fall back to reliable local defaults
    console.warn(
      "[Crisis Service] Gemini API failed (503/High Demand). Using fallback checklist.",
      error
    );
  }

  // Create report regardless of AI availability
  return prisma.crisisReport.create({
    data: {
      userId,
      category: input.category,
      description: input.description,
      actionChecklist: actionChecklist,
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

export async function resolveCrisisReport(
  userId: string,
  id: string,
  resolved: boolean
) {
  const report = await prisma.crisisReport.findFirst({
    where: { id, userId },
  });

  if (!report) {
    return null;
  }

  return prisma.crisisReport.update({
    where: { id },
    data: { resolved },
  });
}