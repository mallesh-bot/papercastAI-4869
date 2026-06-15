import { spawnSync } from "child_process";
import { log } from "../lib/logger";

const MAX_PAGES = 80;
const MIN_TEXT_LENGTH = 100;
const CHUNK_SIZE = 800; // chars / 4 ≈ tokens
const PDF_TIMEOUT_MS = 45000; // 45s max for extraction

export interface PdfResult {
  text: string;
  pages: number;
  chunks: Array<{ text: string; pageNumber: number; chunkIndex: number }>;
}

export async function extractPdf(buffer: Buffer, jobId?: string): Promise<PdfResult> {
  log({ jobId, stage: "pdf_extract", status: "start", meta: { bytes: buffer.length } });

  if (!buffer || buffer.length < 100) {
    throw new Error("PDF file is empty or too small.");
  }

  // Validate PDF magic bytes
  const header = buffer.slice(0, 5).toString("ascii");
  if (!header.startsWith("%PDF")) {
    throw new Error("File does not appear to be a valid PDF.");
  }

  const py = `
import sys
import json
from io import BytesIO

data = sys.stdin.buffer.read()

try:
    from pdfminer.high_level import extract_text
    text = extract_text(BytesIO(data))
    pages = max(1, text.count("\\x0c") + 1)
    print(json.dumps({"text": text, "pages": pages, "error": None}))
except ImportError:
    # Fallback: try pypdf
    try:
        import pypdf
        reader = pypdf.PdfReader(BytesIO(data))
        pages = len(reader.pages)
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
            text += "\\x0c"
        print(json.dumps({"text": text, "pages": pages, "error": None}))
    except ImportError:
        print(json.dumps({"text": "", "pages": 0, "error": "No PDF library available (tried pdfminer, pypdf)"}))
    except Exception as e2:
        print(json.dumps({"text": "", "pages": 0, "error": f"pypdf error: {str(e2)}"}))
except Exception as e:
    print(json.dumps({"text": "", "pages": 0, "error": str(e)}))
`;

  let rawText = "";
  let pages = 1;

  try {
    const result = spawnSync("python3", ["-c", py], {
      input: buffer,
      maxBuffer: 50 * 1024 * 1024,
      timeout: PDF_TIMEOUT_MS,
      encoding: "utf8",
    });

    if (result.error) {
      const errMsg = (result.error as NodeJS.ErrnoException).code === "ETIMEDOUT"
        ? "PDF extraction timed out. The file may be too large or complex."
        : `PDF extraction process error: ${result.error.message}`;
      throw new Error(errMsg);
    }

    if (result.status !== 0) {
      const stderr = result.stderr?.trim() || "Unknown error";
      throw new Error(`PDF extraction failed: ${stderr.slice(0, 200)}`);
    }

    const stdout = result.stdout?.trim();
    if (!stdout) {
      throw new Error("PDF extraction returned no output.");
    }

    let parsed: { text: string; pages: number; error: string | null };
    try {
      parsed = JSON.parse(stdout);
    } catch {
      throw new Error("PDF extraction returned invalid output.");
    }

    if (parsed.error) {
      throw new Error(`PDF parse error: ${parsed.error}`);
    }

    rawText = parsed.text ?? "";
    pages = parsed.pages ?? 1;
  } catch (e) {
    log({ jobId, stage: "pdf_extract", status: "failed", error: String(e) });
    throw e instanceof Error ? e : new Error(String(e));
  }

  if (pages > MAX_PAGES) {
    throw new Error(`PDF has ${pages} pages. Maximum allowed is ${MAX_PAGES}. Please use a shorter paper.`);
  }

  const trimmed = rawText.trim();
  if (trimmed.length < MIN_TEXT_LENGTH) {
    throw new Error(
      "Could not extract text from this PDF. It may be scanned or image-based. " +
      "Please use a text-based PDF (e.g., a digital research paper)."
    );
  }

  const cleaned = cleanText(trimmed);
  const chunkList = chunkText(cleaned);

  log({
    jobId,
    stage: "pdf_extract",
    status: "done",
    meta: { pages, chars: cleaned.length, chunks: chunkList.length }
  });

  return { text: cleaned, pages, chunks: chunkList };
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    // Strip references section
    .replace(/\n\s*(References|Bibliography|Works Cited)\s*\n[\s\S]*$/i, "")
    // Strip page numbers (lone numbers on a line)
    .replace(/^\s*\d{1,4}\s*$/gm, "")
    // Strip URLs
    .replace(/https?:\/\/\S+/g, "")
    // Strip citation markers
    .replace(/\[\d+(?:,\s*\d+)*\]/g, "")
    .replace(/\(\d{4}\)/g, "")
    .replace(/et al\./gi, "and colleagues")
    // Strip form-feed chars
    .replace(/\x0c/g, "\n\n")
    .trim();
}

function chunkText(text: string): Array<{ text: string; pageNumber: number; chunkIndex: number }> {
  const chunks: Array<{ text: string; pageNumber: number; chunkIndex: number }> = [];
  const charsPerChunk = CHUNK_SIZE * 4;
  const words = text.split(/\s+/);
  let current = "";
  let index = 0;

  for (const word of words) {
    current += (current ? " " : "") + word;
    if (current.length >= charsPerChunk) {
      chunks.push({ text: current.trim(), pageNumber: 0, chunkIndex: index++ });
      current = "";
    }
  }
  if (current.trim()) {
    chunks.push({ text: current.trim(), pageNumber: 0, chunkIndex: index });
  }
  return chunks;
}
