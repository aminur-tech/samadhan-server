import { z } from "zod";

export const createExpertProfileSchema = z.object({
  specialty: z.enum(["lawyer", "career_counselor", "psychologist", "financial_planner"]),
});

export const createConsultationSchema = z.object({
  expertId: z.string().uuid(),
  scheduledAt: z.coerce.date(),
  sessionType: z.enum(["chat", "video"]),
});

export const updateConsultationStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]),
});

export type CreateConsultationInput = z.infer<typeof createConsultationSchema>;
