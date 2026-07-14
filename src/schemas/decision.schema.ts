import { z } from "zod";

export const createDecisionSchema = z.object({
  problemStatement: z.string().min(10, "Please describe the decision in more detail"),
  options: z.array(z.string().min(1)).min(2, "Provide at least two options to compare"),
  language: z.enum(["en", "bn"]).default("en"),
});

export type CreateDecisionInput = z.infer<typeof createDecisionSchema>;
