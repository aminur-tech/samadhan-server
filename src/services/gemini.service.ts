import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../config/env";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

// ---- Structured output schemas (Gemini responseSchema format) ----

const decisionResultSchema = {
  type: Type.OBJECT,
  properties: {
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          pros: { type: Type.ARRAY, items: { type: Type.STRING } },
          cons: { type: Type.ARRAY, items: { type: Type.STRING } },
          confidenceScore: { type: Type.NUMBER, description: "0-100" },
        },
        required: ["name", "pros", "cons", "confidenceScore"],
      },
    },
    recommendation: { type: Type.STRING },
    reasoning: { type: Type.STRING },
  },
  required: ["options", "recommendation", "reasoning"],
};

const legalStepsSchema = {
  type: Type.OBJECT,
  properties: {
    caseSummary: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          order: { type: Type.NUMBER },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          office: { type: Type.STRING },
          requiredForms: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimatedFee: { type: Type.STRING },
        },
        required: ["order", "title", "description"],
      },
    },
  },
  required: ["caseSummary", "steps"],
};

const crisisChecklistSchema = {
  type: Type.OBJECT,
  properties: {
    category: { type: Type.STRING },
    urgencyLevel: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] },
    checklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          order: { type: Type.NUMBER },
          action: { type: Type.STRING },
        },
        required: ["order", "action"],
      },
    },
    contacts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          phone: { type: Type.STRING },
          type: { type: Type.STRING },
        },
        required: ["name", "phone"],
      },
    },
  },
  required: ["category", "urgencyLevel", "checklist", "contacts"],
};

// ---- Prompt builders ----

function buildDecisionPrompt(problem: string, options: string[], language: string): string {
  return `You are a decision-support assistant for the Samadhan.com "Co-Pilot Life" platform.
Respond in ${language}. Analyze the following decision problem and options.
Return ONLY valid JSON matching the required schema.

Problem: ${problem}
Options being weighed: ${options.join(", ")}

For each option, provide realistic pros, cons, and a confidence score (0-100)
reflecting how favorable that option looks given typical financial, risk, and
market considerations. Then give an overall recommendation and reasoning.`;
}

function buildLegalPrompt(caseType: string, description: string, language: string): string {
  return `You are a bureaucratic/legal navigation assistant for Samadhan.com.
Respond in ${language}. The user needs plain-language, step-by-step guidance.
Return ONLY valid JSON matching the required schema.

Case type: ${caseType}
Description: ${description}

Provide an ordered list of steps including which office to visit, required
forms, and estimated fees where applicable. This is general procedural
guidance, not formal legal advice.`;
}

function buildCrisisPrompt(category: string, description: string, language: string): string {
  return `You are an emergency-response assistant for Samadhan.com's SOS module.
Respond in ${language}. Return ONLY valid JSON matching the required schema.

Crisis category: ${category}
Description: ${description}

Provide an ordered, actionable checklist the user should follow immediately,
and a list of relevant local support contacts (type: police | medical | cybercrime | financial | helpline).
Prioritize user safety and clarity. Keep each checklist action short and concrete.`;
}

function parseJsonResponse(text: string | undefined): unknown {
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return JSON.parse(text);
}

// ---- Public service functions ----

export async function generateDecisionAnalysis(
  problem: string,
  options: string[],
  language = "en"
) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: buildDecisionPrompt(problem, options, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: decisionResultSchema,
    },
  });

  return parseJsonResponse(response.text);
}

export async function generateLegalSteps(
  caseType: string,
  description: string,
  language = "en"
) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: buildLegalPrompt(caseType, description, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: legalStepsSchema,
    },
  });

  return parseJsonResponse(response.text);
}

export async function generateCrisisChecklist(
  category: string,
  description: string,
  language = "en"
) {
  // flash model for crisis support: latency matters most here (see docs §16)
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: buildCrisisPrompt(category, description, language),
    config: {
      responseMimeType: "application/json",
      responseSchema: crisisChecklistSchema,
    },
  });

  return parseJsonResponse(response.text);
}
