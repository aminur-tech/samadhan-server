import { z } from "zod";

export const createLegalCaseSchema = z.object({
  caseType: z.string().min(2, "caseType is required (e.g. 'lost_land_deed')"),
  description: z.string().min(10, "Please describe the issue in more detail"),
  language: z.enum(["en", "bn"]).default("en"),
});

export type CreateLegalCaseInput = z.infer<typeof createLegalCaseSchema>;
