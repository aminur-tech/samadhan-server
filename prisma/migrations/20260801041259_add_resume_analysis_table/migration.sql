/*
  Warnings:

  - You are about to drop the `ResumeMatch` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ResumeMatch" DROP CONSTRAINT "ResumeMatch_userId_fkey";

-- DropTable
DROP TABLE "ResumeMatch";

-- CreateTable
CREATE TABLE "ResumeAnalysis" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyName" TEXT,
    "jobTitle" TEXT,
    "recruiterEmail" TEXT,
    "jobDescription" TEXT NOT NULL,
    "atsScore" INTEGER NOT NULL DEFAULT 0,
    "matchedSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "missingSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "suggestions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "originalResumeText" TEXT NOT NULL,
    "originalFileUrl" TEXT,
    "structuredResume" JSONB,
    "updatedResumeText" TEXT,
    "optimizedResumeLatex" TEXT,
    "optimizedResumePdfUrl" TEXT,
    "optimizedResumeTexUrl" TEXT,
    "coverLetter" TEXT,
    "applicationEmail" JSONB,
    "pdfGeneratedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumeAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ResumeAnalysis_userId_idx" ON "ResumeAnalysis"("userId");

-- AddForeignKey
ALTER TABLE "ResumeAnalysis" ADD CONSTRAINT "ResumeAnalysis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
