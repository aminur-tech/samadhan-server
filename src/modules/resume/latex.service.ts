import { ResumeDocument } from "./resume.schema";

/**
 * Escapes reserved LaTeX characters to prevent parser corruption and injection.
 */
export function escapeLatex(value: string | null | undefined): string {
  if (!value) return "";

  return String(value)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/&/g, "\\&")
    .replace(/%/g, "\\%")
    .replace(/\$/g, "\\$")
    .replace(/#/g, "\\#")
    .replace(/_/g, "\\_")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/\~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

/**
 * Safely encodes URL for \href parameter
 */
function escapeUrl(url: string | null | undefined): string {
  if (!url) return "";
  // Ensure http/https protocol prefix if missing
  let safeUrl = url.trim();
  if (safeUrl.startsWith("mailto:")) {
    return safeUrl.replace(/%/g, "\\%").replace(/#/g, "\\#").replace(/_/g, "\\_");
  }
  if (!/^https?:\/\//i.test(safeUrl)) {
    safeUrl = `https://${safeUrl}`;
  }
  return safeUrl.replace(/%/g, "\\%").replace(/#/g, "\\#").replace(/_/g, "\\_");
}

/**
 * Constructs a production-grade, ATS-parseable LaTeX resume.
 */
export function buildLatexResume(resume: ResumeDocument): string {
  const name = escapeLatex(resume.name || "Candidate Name");
  const title = escapeLatex(resume.title || "");

  // Contact details line construction
  const contactParts: string[] = [];
  if (resume.contact?.email) {
    const email = escapeLatex(resume.contact.email);
    contactParts.push(`\\href{${escapeUrl(`mailto:${resume.contact.email}`)}}{${email}}`);
  }
  if (resume.contact?.phone) {
    contactParts.push(escapeLatex(resume.contact.phone));
  }
  if (resume.contact?.location) {
    contactParts.push(escapeLatex(resume.contact.location));
  }
  if (resume.contact?.linkedin) {
    contactParts.push(`\\href{${escapeUrl(resume.contact.linkedin)}}{LinkedIn}`);
  }
  if (resume.contact?.github) {
    contactParts.push(`\\href{${escapeUrl(resume.contact.github)}}{GitHub}`);
  }
  if (resume.contact?.portfolio) {
    contactParts.push(`\\href{${escapeUrl(resume.contact.portfolio)}}{Portfolio}`);
  }

  const contactLine = contactParts.join(" \\textbar{} ");

  // Summary Section
  let summarySection = "";
  if (resume.summary?.trim()) {
    summarySection = `
\\section*{Professional Summary}
${escapeLatex(resume.summary.trim())}
\\vspace{-5pt}
`;
  }

  // Skills Section
  let skillsSection = "";
  if (resume.skills && resume.skills.length > 0) {
    const skillLines = resume.skills
      .filter((s) => s.category && s.items?.length)
      .map((s) => `\\textbf{${escapeLatex(s.category)}:} ${s.items.map(escapeLatex).join(", ")}`)
      .join(" \\\\\n");

    if (skillLines) {
      skillsSection = `
\\section*{Technical Skills}
\\begin{itemize}[leftmargin=0.15in, label={}]
  \\small{\\item{
    ${skillLines}
  }}
\\end{itemize}
\\vspace{-10pt}
`;
    }
  }

  // Experience Section
  let experienceSection = "";
  if (resume.experience && resume.experience.length > 0) {
    const expItems = resume.experience
      .map((exp) => {
        const company = escapeLatex(exp.company);
        const position = escapeLatex(exp.position);
        const location = escapeLatex(exp.location || "");
        const dates = escapeLatex([exp.startDate, exp.endDate].filter(Boolean).join(" -- "));

        const validBullets = (exp.bullets || []).filter((b) => b && b.trim());
        const bulletsContent =
          validBullets.length > 0
            ? `\\resumeItemListStart\n${validBullets.map((b) => `    \\item ${escapeLatex(b)}`).join("\n")}\n\\resumeItemListEnd`
            : "";

        return `
  \\resumeSubheading
    {${position}}{${dates}}
    {${company}}{${location}}
  ${bulletsContent}`;
      })
      .join("\n");

    experienceSection = `
\\section*{Professional Experience}
\\resumeSubHeadingListStart
${expItems}
\\resumeSubHeadingListEnd
\\vspace{-10pt}
`;
  }

  // Projects Section
  let projectsSection = "";
  if (resume.projects && resume.projects.length > 0) {
    const projItems = resume.projects
      .map((proj) => {
        const pName = escapeLatex(proj.name);
        const tech = proj.technologies ? ` \\textbar{} \\emph{${escapeLatex(proj.technologies)}}` : "";
        const url = proj.url ? ` \\textbar{} \\href{${escapeUrl(proj.url)}}{Link}` : "";

        const validBullets = (proj.bullets || []).filter((b) => b && b.trim());
        const bulletsContent =
          validBullets.length > 0
            ? `\\resumeItemListStart\n${validBullets.map((b) => `    \\item ${escapeLatex(b)}`).join("\n")}\n\\resumeItemListEnd`
            : "";

        return `
  \\item
  \\begin{tabularx}{\\linewidth}{X r}
    \\textbf{${pName}}${tech}${url} & \\\\
  \\end{tabularx}\\vspace{-5pt}
  ${bulletsContent}`;
      })
      .join("\n");

    projectsSection = `
\\section*{Projects}
\\resumeSubHeadingListStart
${projItems}
\\resumeSubHeadingListEnd
\\vspace{-10pt}
`;
  }

  // Education Section (Fixed argument ordering: Institution, Location, Degree, Dates)
  let educationSection = "";
  if (resume.education && resume.education.length > 0) {
    const eduItems = resume.education
      .map((edu) => {
        const inst = escapeLatex(edu.institution);
        const deg = escapeLatex(edu.degree);
        const loc = escapeLatex(edu.location || "");
        const dates = escapeLatex([edu.startDate, edu.endDate].filter(Boolean).join(" -- "));

        return `
  \\resumeSubheading
    {${inst}}{${dates}}
    {${deg}}{${loc}}`;
      })
      .join("\n");

    educationSection = `
\\section*{Education}
\\resumeSubHeadingListStart
${eduItems}
\\resumeSubHeadingListEnd
\\vspace{-10pt}
`;
  }

  // Certifications Section
  let certsSection = "";
  if (resume.certifications && resume.certifications.length > 0) {
    const validCerts = resume.certifications.filter((c) => c && c.trim());
    if (validCerts.length > 0) {
      const certList = validCerts.map((c) => `\\item ${escapeLatex(c)}`).join("\n");
      certsSection = `
\\section*{Certifications}
\\begin{itemize}[leftmargin=0.15in]
  \\small{
${certList}
  }
\\end{itemize}
\\vspace{-10pt}
`;
    }
  }

  return `\\documentclass[letterpaper,10pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{enumitem}
\\usepackage[pdftex,colorlinks=true,linkcolor=blue,urlcolor=blue]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage{pbox}

\\pagestyle{fancy}
\\fancyhf{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\textwidth}{1.0in}
\\addtolength{\\topmargin}{-0.6in}
\\addtolength{\\textheight}{1.2in}

\\urlstyle{same}
\\raggedright
\\raggedbottom

\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large\\bfseries
}{}{0em}{}[\\color{black}\\line(1,0){500} \\vspace{-5pt}]

\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-2pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-1pt}\\item
    \\begin{tabularx}{\\linewidth}{X r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabularx}\\vspace{-5pt}
}

\\newcommand{\\resumeSubItem}[1]{\\resumeItem{#1}\\vspace{-4pt}}
\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}[leftmargin=0.2in]}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

\\begin{center}
  {\\Huge \\scshape ${name}} \\\\ \\vspace{2pt}
  ${title ? `{\\large \\emph{${title}}} \\\\ \\vspace{2pt}` : ""}
  \\small ${contactLine}
\\end{center}

${summarySection}
${skillsSection}
${experienceSection}
${projectsSection}
${educationSection}
${certsSection}

\\end{document}
`;
}