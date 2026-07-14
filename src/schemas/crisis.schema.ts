import { z } from "zod";

export const crisisCategoryEnum = z.enum(["medical", "cybercrime", "financial_fraud"]);

export const createCrisisReportSchema = z.object({
  category: crisisCategoryEnum,
  description: z.string().min(5, "Please briefly describe the emergency"),
  language: z.enum(["en", "bn"]).default("en"),
});

export const resolveCrisisReportSchema = z.object({
  resolved: z.boolean(),
});

export type CreateCrisisReportInput = z.infer<typeof createCrisisReportSchema>;
