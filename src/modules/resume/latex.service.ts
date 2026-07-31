import { ResumeDocument } from "./resume.schema";

/**
 * Escapes reserved LaTeX characters to prevent parser corruption and injection.
 */
export function escapeLatex(value: string | null | undefined): string {
  if (!value) return "";

  return value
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
 * Constructs a production-grade, ATS-parseable LaTeX resume.
 */
export function buildLatexResume(resume: ResumeDocument): string {
  const name = escapeLatex(resume.name || "Candidate Name");
  const title = escapeLatex(resume.title || "");
  
  // Contact details line construction
  const contactParts: string[] = [];
  if (resume.contact.email) contactParts.push(`\\href{mailto:${resume.contact.email}}{${escapeLatex(resume.contact.email)}}`);
  if (resume.contact.phone) contactParts.push(escapeLatex(resume.contact.phone));
  if (resume.contact.location) contactParts.push(escapeLatex(resume.contact.location));
  if (resume.contact.linkedin) contactParts.push(`\\href{${resume.contact.linkedin}}{LinkedIn}`);
  if (resume.contact.github) contactParts.push(`\\href{${resume.contact.github}}{GitHub}`);
  if (resume.contact.portfolio) contactParts.push(`\\href{${resume.contact.portfolio}}{Portfolio}`);

  const contactLine = contactParts.join(" $|$ ");

  // Summary Section
  let summarySection = "";
  if (resume.summary) {
    summarySection = `
\\section*{Professional Summary}
\\pbox{\\textwidth}{${escapeLatex(resume.summary)}}
\\vspace{-5pt}
`;
  }

  // Skills Section
  let skillsSection = "";
  if (resume.skills && resume.skills.length > 0) {
    const skillLines = resume.skills
      .map((s: { category: string; items: string[] }) => `\\textbf{${escapeLatex(s.category)}:} ${s.items.map(escapeLatex).join(", ")}`)
      .join(" \\\\\n");
    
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

  // Experience Section
  let experienceSection = "";
  if (resume.experience && resume.experience.length > 0) {
    const expItems = resume.experience.map((exp: { company: string; position: string; location?: string; startDate?: string; endDate?: string; bullets: string[] }) => {
      const company = escapeLatex(exp.company);
      const position = escapeLatex(exp.position);
      const location = escapeLatex(exp.location || "");
      const dates = escapeLatex([exp.startDate, exp.endDate].filter(Boolean).join(" -- "));
      
      const bullets = exp.bullets
        .map((bullet: string) => `    \\item ${escapeLatex(bullet)}`)
        .join("\n");

      return `
  \\resumeSubheading
    {${position}}{${dates}}
    {${company}}{${location}}
  \\resumeItemListStart
${bullets}
  \\resumeItemListEnd`;
    }).join("\n");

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
    const projItems = resume.projects.map((proj: { name: string; technologies?: string; url?: string; bullets: string[] }) => {
      const pName = escapeLatex(proj.name);
      const tech = proj.technologies ? ` $|$ \\emph{${escapeLatex(proj.technologies)}}` : "";
      const url = proj.url ? ` $|$ \\href{${proj.url}}{Link}` : "";
      
      const bullets = proj.bullets
        .map((bullet: string) => `    \\item ${escapeLatex(bullet)}`)
        .join("\n");

      return `
  \\item
  \\begin{tabularx}{\\linewidth}{X r}
    \\textbf{${pName}}${tech}${url} & \\\\
  \\end{tabularx}\\vspace{-5pt}
  \\resumeItemListStart
${bullets}
  \\resumeItemListEnd`;
    }).join("\n");

    projectsSection = `
\\section*{Projects}
\\resumeSubHeadingListStart
${projItems}
\\resumeSubHeadingListEnd
\\vspace{-10pt}
`;
  }

  // Education Section
  let educationSection = "";
  if (resume.education && resume.education.length > 0) {
    const eduItems = resume.education.map((edu: { institution: string; degree: string; location?: string; startDate?: string; endDate?: string; details?: string }) => {
      const inst = escapeLatex(edu.institution);
      const deg = escapeLatex(edu.degree);
      const loc = escapeLatex(edu.location || "");
      const dates = escapeLatex([edu.startDate, edu.endDate].filter(Boolean).join(" -- "));
      
      return `
  \\resumeSubheading
    {${inst}}{${loc}}
    {${deg}}{${dates}}`;
    }).join("\n");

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
    const certList = resume.certifications.map((c: string) => `\\item ${escapeLatex(c)}`).join("\n");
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