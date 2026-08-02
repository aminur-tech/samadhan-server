export interface ResumePreviewStatus {
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  message: string;
  pdfUrl?: string;
  texUrl?: string;
  pdfBase64?: string;
  error?: string;
  details?: Record<string, unknown>;
}

export interface CoverLetterOptions {
  companyName: string;
  hiringManager?: string;
  tone?: "professional" | "confident" | "warm" | "concise";
  length?: "short" | "medium" | "long";
}

export interface ResumeOptimizerResult {
  atsScore: number;
  keywordMatch: number;
  missingSkills: string[];
  missingKeywords: string[];
  grammar: number;
  formatting: number;
  impactScore: number;
  recommendations: string[];
  sectionScores: Record<string, number>;
  skillGap: Array<{ skill: string; required: boolean }>;
}

export interface ApplicationPayload {
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
  source?: string;
  portal?: "greenhouse" | "lever" | "ashby" | "workday" | "generic";
  resumeUrl?: string;
  coverLetterUrl?: string;
  notes?: string;
}

export interface ApplicationRecord {
  id: string;
  status: "applied" | "interview" | "rejected" | "offer";
  createdAt: string;
  companyName?: string;
  jobTitle?: string;
  portal?: string;
  resumeUrl?: string;
  coverLetterUrl?: string;
}
