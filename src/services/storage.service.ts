import PDFParser from "pdf2json";
import mammoth from "mammoth";
import { supabaseAdmin } from "../lib/supabase";

function parsePdfBuffer(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, true);

    pdfParser.on("pdfParser_dataError", (errData: Error | { parserError: Error }) => {
      const error = "parserError" in errData ? errData.parserError : errData;
      reject(error);
    });

    pdfParser.on("pdfParser_dataReady", () => {
      const rawText = pdfParser.getRawTextContent();
      resolve(rawText);
    });

    pdfParser.parseBuffer(buffer);
  });
}

export async function parseUploadedFile(file: Express.Multer.File): Promise<string> {
  if (file.mimetype === "application/pdf") {
    return parsePdfBuffer(file.buffer);
  }

  if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    return value;
  }

  throw new Error("Unsupported file type. Please upload a PDF or DOCX file.");
}

export async function uploadToSupabaseStorage(
  file: Express.Multer.File,
  userId: string
): Promise<string> {
  const fileName = `${userId}-${Date.now()}-${file.originalname}`;

  const { error } = await supabaseAdmin.storage
    .from("resumes")
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data } = supabaseAdmin.storage
    .from("resumes")
    .getPublicUrl(fileName);

  return data.publicUrl;
}