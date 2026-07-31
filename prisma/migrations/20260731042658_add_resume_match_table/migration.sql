-- CreateTable
CREATE TABLE "ResumeMatch" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "atsScore" INTEGER NOT NULL,
    "companyName" TEXT NOT NULL,
    "recruiterEmail" TEXT,
    "jobTitle" TEXT NOT NULL,
    "matchedSkills" TEXT[],
    "missingSkills" TEXT[],
    "suggestions" TEXT[],
    "originalResume" TEXT NOT NULL,
    "updatedResume" TEXT NOT NULL,
    "coverLetter" TEXT NOT NULL,
    "fileUrl" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "ResumeMatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ResumeMatch_userId_idx" ON "ResumeMatch"("userId");

-- AddForeignKey
ALTER TABLE "ResumeMatch" ADD CONSTRAINT "ResumeMatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
