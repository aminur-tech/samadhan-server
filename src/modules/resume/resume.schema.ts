import { z } from "zod";

export const ContactSchema = z.object({
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  location: z.string().optional().or(z.literal("")),
  linkedin: z.string().optional().or(z.literal("")),
  github: z.string().optional().or(z.literal("")),
  portfolio: z.string().optional().or(z.literal("")),
});

export const SkillCategorySchema = z.object({
  category: z.string(),
  items: z.array(z.string()),
});

export const ExperienceSchema = z.object({
  company: z.string(),
  position: z.string(),
  location: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  bullets: z.array(z.string()),
});

export const ProjectSchema = z.object({
  name: z.string(),
  technologies: z.string().optional(),
  url: z.string().optional(),
  bullets: z.array(z.string()),
});

export const EducationSchema = z.object({
  institution: z.string(),
  degree: z.string(),
  location: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  details: z.string().optional(),
});

export const LanguageSchema = z.object({
  language: z.string(),
  level: z.string(),
});

export const ResumeDocumentSchema = z.object({
  name: z.string(),
  title: z.string().optional(),
  contact: ContactSchema,
  summary: z.string().optional(),
  skills: z.array(SkillCategorySchema).default([]),
  experience: z.array(ExperienceSchema).default([]),
  projects: z.array(ProjectSchema).default([]),
  education: z.array(EducationSchema).default([]),
  certifications: z.array(z.string()).optional().default([]),
  languages: z.array(LanguageSchema).optional().default([]),
});

export const GeneratePdfRequestSchema = z.object({
  analysisId: z.string().uuid("Invalid analysis ID format"),
});

export type ResumeDocument = z.infer<typeof ResumeDocumentSchema>;
export type GeneratePdfRequest = z.infer<typeof GeneratePdfRequestSchema>;