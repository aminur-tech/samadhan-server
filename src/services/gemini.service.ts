import { env } from "../config/env";
import { ResumeDocument } from "../modules/resume/resume.schema";
import { RESUME_TAILOR_SYSTEM_PROMPT } from "../modules/resume/resume.prompt";

const aiPromise = import("@google/genai").then(
  ({ GoogleGenAI }) => new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }),
);

// Helper to resolve human-readable language instruction
function getLanguageInstruction(languageCode: string): string {
  switch (languageCode?.toLowerCase()) {
    case "bn":
    case "bangla":
    case "bengali":
      return "Bengali (বাংলা). All JSON string properties, titles, descriptions, pros, cons, and reasoning MUST be written entirely in fluent Bengali script.";
    case "en":
    case "english":
    default:
      return "English. All JSON string values must be written in English.";
  }
}

// ---- Structured output schemas (Gemini responseSchema format) ----

const decisionResultSchema = {
  type: "OBJECT",
  properties: {
    options: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          pros: { type: "ARRAY", items: { type: "STRING" } },
          cons: { type: "ARRAY", items: { type: "STRING" } },
          confidenceScore: { type: "NUMBER", description: "0-100" },
        },
        required: ["name", "pros", "cons", "confidenceScore"],
      },
    },
    recommendation: { type: "STRING" },
    reasoning: { type: "STRING" },
  },
  required: ["options", "recommendation", "reasoning"],
};

const legalStepsSchema = {
  type: "OBJECT",
  properties: {
    caseSummary: { type: "STRING" },
    steps: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          order: { type: "NUMBER" },
          title: { type: "STRING" },
          description: { type: "STRING" },
          office: { type: "STRING" },
          requiredForms: { type: "ARRAY", items: { type: "STRING" } },
          estimatedFee: { type: "STRING" },
        },
        required: ["order", "title", "description"],
      },
    },
  },
  required: ["caseSummary", "steps"],
};

const crisisChecklistSchema = {
  type: "OBJECT",
  properties: {
    category: { type: "STRING" },
    urgencyLevel: {
      type: "STRING",
      enum: ["low", "medium", "high", "critical"],
    },
    checklist: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          order: { type: "NUMBER" },
          action: { type: "STRING" },
        },
        required: ["order", "action"],
      },
    },
    contacts: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          phone: { type: "STRING" },
          type: { type: "STRING" },
        },
        required: ["name", "phone"],
      },
    },
  },
  required: ["category", "urgencyLevel", "checklist", "contacts"],
};

// resume
const resumeMatchSchema = {
  type: "OBJECT",
  properties: {
    atsScore: { type: "NUMBER", description: "Match score between 0 and 100" },
    matchedSkills: { type: "ARRAY", items: { type: "STRING" } },
    missingSkills: { type: "ARRAY", items: { type: "STRING" } },
    suggestions: { type: "ARRAY", items: { type: "STRING" } },
    companyName: { type: "STRING" },
    jobTitle: { type: "STRING" },
    recruiterEmail: { type: "STRING" },
    coverLetter: { type: "STRING" },
    applicationEmail: {
      type: "OBJECT",
      properties: {
        subject: { type: "STRING" },
        body: { type: "STRING" },
      },
      required: ["subject", "body"],
    },
    structuredResume: {
      type: "OBJECT",
      properties: {
        name: { type: "STRING" },
        title: { type: "STRING" },
        contact: {
          type: "OBJECT",
          properties: {
            email: { type: "STRING" },
            phone: { type: "STRING" },
            location: { type: "STRING" },
            linkedin: { type: "STRING" },
            github: { type: "STRING" },
            portfolio: { type: "STRING" },
          },
        },
        summary: { type: "STRING" },
        skills: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              category: { type: "STRING" },
              items: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["category", "items"],
          },
        },
        experience: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              company: { type: "STRING" },
              position: { type: "STRING" },
              location: { type: "STRING" },
              startDate: { type: "STRING" },
              endDate: { type: "STRING" },
              bullets: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["company", "position", "bullets"],
          },
        },
        projects: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              name: { type: "STRING" },
              technologies: { type: "STRING" },
              url: { type: "STRING" },
              bullets: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["name", "bullets"],
          },
        },
        education: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              institution: { type: "STRING" },
              degree: { type: "STRING" },
            },
            required: ["institution", "degree"],
          },
        },
      },
      required: ["name", "contact"],
    },
  },
  required: [
    "atsScore",
    "matchedSkills",
    "missingSkills",
    "suggestions",
    "companyName",
    "jobTitle",
    "coverLetter",
    "applicationEmail",
    "structuredResume",
  ],
};

// ---- Response Type Interfaces ----

export interface DecisionOption {
  name: string;
  pros: string[];
  cons: string[];
  confidenceScore: number;
}

export interface DecisionResult {
  options: DecisionOption[];
  recommendation: string;
  reasoning: string;
}

export interface LegalStep {
  order: number;
  title: string;
  description: string;
  office?: string;
  requiredForms?: string[];
  estimatedFee?: string;
}

export interface LegalStepsResult {
  caseSummary: string;
  steps: LegalStep[];
}

export interface CrisisChecklistItem {
  order: number;
  action: string;
}

export interface CrisisContact {
  name: string;
  phone: string;
  type?: string;
}

export interface CrisisChecklistResult {
  category: string;
  urgencyLevel: "low" | "medium" | "high" | "critical";
  checklist: CrisisChecklistItem[];
  contacts: CrisisContact[];
}

export interface ResumeAnalysisAIResult {
  atsScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  suggestions: string[];
  companyName: string;
  jobTitle: string;
  recruiterEmail: string | null;
  coverLetter: string;
  applicationEmail: {
    subject: string;
    body: string;
  };
  structuredResume: ResumeDocument;
}

// ---- Prompt builders ----

function buildDecisionPrompt(
  problem: string,
  options: string[],
  language: string,
): string {
  const langInstruction = getLanguageInstruction(language);

  return `You are a decision-support assistant for the Samadhan.com "Co-Pilot Life" platform.
CRITICAL LANGUAGE INSTRUCTION: You must respond in ${langInstruction}

Analyze the following decision problem and options.
Return ONLY valid JSON matching the required schema.

Problem: ${problem}
Options being weighed: ${options.join(", ")}

For each option, provide realistic pros, cons, and a confidence score (0-100)
reflecting how favorable that option looks given typical financial, risk, and
market considerations. Then give an overall recommendation and reasoning.`;
}

function buildLegalPrompt(
  caseType: string,
  description: string,
  language: string,
): string {
  const langInstruction = getLanguageInstruction(language);

  return `You are a bureaucratic/legal navigation assistant for Samadhan.com.
CRITICAL LANGUAGE INSTRUCTION: You must respond in ${langInstruction}

The user needs plain-language, step-by-step guidance.
Return ONLY valid JSON matching the required schema.

Case type: ${caseType}
Description: ${description}

Provide an ordered list of steps including which office to visit, required
forms, and estimated fees where applicable. This is general procedural
guidance, not formal legal advice.`;
}

function buildCrisisPrompt(
  category: string,
  description: string,
  language: string,
): string {
  const langInstruction = getLanguageInstruction(language);

  return `You are an emergency-response assistant for Samadhan.com's SOS module.
CRITICAL LANGUAGE INSTRUCTION: You must respond in ${langInstruction}

Return ONLY valid JSON matching the required schema.

Crisis category: ${category}
Description: ${description}

Provide an ordered, actionable checklist the user should follow immediately,
and a list of relevant local support contacts (type: police | medical | cybercrime | financial | helpline).
Prioritize user safety and clarity. Keep each checklist action short and concrete.`;
}

function buildResumeMatchPrompt(
  resumeText: string,
  jobDescription: string,
  language: string,
): string {
  // The language instruction is part of the main system prompt for this one.
  return `${RESUME_TAILOR_SYSTEM_PROMPT}

Job Description:
---
${jobDescription}
---

User's Resume:
---
${resumeText}
---`;
}

function parseJsonResponse<T>(text: string | undefined): T {
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return JSON.parse(text) as T;
}

// ---- Public service functions ----

export async function generateDecisionAnalysis(
  problem: string,
  options: string[],
  language = "en",
) {
  const ai = await aiPromise;
  const response = await ai.models.generateContent({
    // Use the '-latest' tag for the most recent stable version of the model.
    model: "gemini-3.5-flash",
    contents: buildDecisionPrompt(problem, options, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: decisionResultSchema,
    },
  });

  return parseJsonResponse<DecisionResult>(response.text);
}

export async function generateLegalSteps(
  caseType: string,
  description: string,
  language = "en"
) {
  const ai = await aiPromise;
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: buildLegalPrompt(caseType, description, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: legalStepsSchema,
    },
  });

  return parseJsonResponse<LegalStepsResult>(response.text);
}

export async function generateCrisisChecklist(
  category: string,
  description: string,
  language = "en",
) {
  const ai = await aiPromise;
  const response = await ai.models.generateContent({
    // Use the '-latest' tag for the most recent stable version of the model.
    model: "gemini-3.5-flash",
    contents: buildCrisisPrompt(category, description, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: crisisChecklistSchema,
    },
  });

  return parseJsonResponse<CrisisChecklistResult>(response.text);
}

export async function generateResumeMatch(
  resumeText: string,
  jobDescription: string,
  language = "en",
) {
  const ai = await aiPromise;
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: buildResumeMatchPrompt(resumeText, jobDescription, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: resumeMatchSchema,
    },
  });

  return parseJsonResponse<ResumeAnalysisAIResult>(response.text);
}