import { prisma } from "../lib/prisma";
import { AppError } from "../middleware/error.middleware";
import { CreateConsultationInput } from "../schemas/consultation.schema";

type Role = "USER" | "EXPERT" | "ADMIN";
type ConsultationStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

// The Prisma namespace is not consistently exported in all environments.
// To robustly get the type for the transaction client, we can derive it.
// This is equivalent to the official `Prisma.TransactionClient` type.
type TransactionClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function listExperts(specialty?: string) {
  return prisma.expert.findMany({
    where: {
      verified: true,
      ...(specialty ? { specialty } : {}),
    },
    include: {
      profile: { select: { fullName: true } },
    },
    orderBy: { rating: "desc" },
  });
}

export async function createExpertProfile(profileId: string, specialty: string) {
  return prisma.expert.upsert({
    where: { profileId },
    update: { specialty },
    create: { profileId, specialty, verified: false },
  });
}

/**
 * Books a consultation slot for a given expert/time, guarding against
 * double-booking with a row-locking interactive transaction (§6.3).
 * Prisma has no native row-lock API, so this uses $queryRaw with
 * `FOR UPDATE NOWAIT` inside `$transaction`.
 */
export async function createConsultation(userId: string, input: CreateConsultationInput) {
  const expert = await prisma.expert.findUnique({ where: { id: input.expertId } });
  if (!expert || !expert.verified) {
    throw new AppError("Expert not found or not verified", 404);
  }

  return prisma.$transaction(async (tx: TransactionClient) => {
    let conflicting: unknown[];
    try {
      conflicting = await tx.$queryRaw`
        SELECT id FROM "Consultation"
        WHERE "expertId" = ${input.expertId}
          AND "scheduledAt" = ${input.scheduledAt}
          AND status IN ('PENDING', 'CONFIRMED')
        FOR UPDATE NOWAIT
      `;
    } catch {
      // NOWAIT raises immediately if another transaction already holds the lock
      throw new AppError("This slot is currently being booked by someone else, try again", 409);
    }

    if (conflicting.length > 0) {
      throw new AppError("This slot is already booked", 409);
    }

    return tx.consultation.create({
      data: {
        userId,
        expertId: input.expertId,
        scheduledAt: input.scheduledAt,
        sessionType: input.sessionType,
        status: "PENDING",
      },
    });
  });
}

export async function listConsultationsForUser(userId: string) {
  return prisma.consultation.findMany({
    where: { userId },
    include: { expert: { include: { profile: { select: { fullName: true } } } } },
    orderBy: { scheduledAt: "desc" },
  });
}

export async function updateConsultationStatus(
  userId: string,
  role: Role,
  id: string,
  status: ConsultationStatus
) {
  // A user can cancel their own consultation; only an EXPERT (owning the slot)
  // or ADMIN can confirm/complete it. Enforced here since Prisma bypasses RLS (§7).
  const consultation = await prisma.consultation.findUnique({
    where: { id },
    include: { expert: true },
  });

  if (!consultation) throw new AppError("Consultation not found", 404);

  const isOwner = consultation.userId === userId;
  const isAssignedExpert = consultation.expert.profileId === userId;

  if (!isOwner && !isAssignedExpert && role !== "ADMIN") {
    throw new AppError("Not authorized to update this consultation", 403);
  }

  if (isOwner && !isAssignedExpert && role !== "ADMIN" && status !== "CANCELLED") {
    throw new AppError("Users may only cancel their own consultations", 403);
  }

  return prisma.consultation.update({
    where: { id },
    data: { status },
  });
}
