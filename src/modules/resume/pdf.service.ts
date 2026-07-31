import fs from "fs-extra";
import path from "path";
import os from "os";
import { execFile } from "child_process";
import { promisify } from "util";
import { supabaseAdmin } from "../../lib/supabase";


const execFileAsync = promisify(execFile);

export interface CompilePdfResult {
  pdfBuffer: Buffer;
  texString: string;
}

/**
 * Compiles LaTeX source text into a PDF buffer using a isolated temporary workspace.
 */
export async function compileLatexToPdf(texSource: string): Promise<CompilePdfResult> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "resume-latex-"));
  const texPath = path.join(tmpDir, "resume.tex");
  const pdfPath = path.join(tmpDir, "resume.pdf");

  try {
    // Write source file
    await fs.writeFile(texPath, texSource, "utf8");

    // Execute pdflatex safely using execFile (prevents shell injection)
    const compilerPath = process.env.LATEX_COMPILER_PATH || "pdflatex";
    
    // Run twice for references if needed, with shell escape disabled
    await execFileAsync(compilerPath, [
      "-interaction=nonstopmode",
      "-no-shell-escape",
      "-output-directory", tmpDir,
      texPath
    ], { timeout: 30000 });

    if (!(await fs.pathExists(pdfPath))) {
      throw new Error("PDF file was not created by the compiler.");
    }

    const pdfBuffer = await fs.readFile(pdfPath);
    return { pdfBuffer, texString: texSource };

  } catch (error: any) {
    console.error("LaTeX Compilation Server Error Log:", error.stderr || error.message);
    throw new Error("LATEX_COMPILATION_FAILED");
  } finally {
    // Clean up temporary workspace directory asynchronously
    await fs.remove(tmpDir).catch((err: any) => console.error("Temp cleanup error:", err));
  }
}

/**
 * Uploads generated PDF and TEX files to secure cloud storage (Supabase).
 */
export async function uploadGeneratedDocument(
  userId: string,
  analysisId: string,
  buffer: Buffer,
  fileExtension: "pdf" | "tex"
): Promise<string> {
  const bucket = process.env.STORAGE_BUCKET || "resumes";
  const filePath = `generated/${userId}/${analysisId}_optimized.${fileExtension}`;
  const contentType = fileExtension === "pdf" ? "application/pdf" : "text/x-tex";

  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(filePath, buffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    console.error(`Storage upload error [${fileExtension}]:`, error);
    throw new Error("STORAGE_UPLOAD_FAILED");
  }

  const { data: publicUrlData } = supabaseAdmin.storage
    .from(bucket)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}