import "server-only";
import { HttpError } from "./http";

/**
 * Teacher-uploaded material, ready to send to Claude.
 * PDFs and photos go to Claude as they are (it reads text, tables and figures).
 * Word and PowerPoint files are turned into text here. Files are not stored.
 */
export type MaterialPart =
  | { type: "pdf"; name: string; data: string }
  | { type: "image"; name: string; media_type: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; data: string }
  | { type: "text"; name: string; text: string };

export const MAX_FILES = 6;
const MAX_TEXT = 120_000; // characters per file
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

function ext(name: string) {
  return name.toLowerCase().split(".").pop() ?? "";
}

export async function readMaterial(files: File[], pasted: string): Promise<MaterialPart[]> {
  if (files.length > MAX_FILES) throw new HttpError(400, `Please attach at most ${MAX_FILES} files.`);
  const parts: MaterialPart[] = [];

  for (const f of files) {
    const name = f.name || "file";
    const buf = Buffer.from(await f.arrayBuffer());
    const e = ext(name);
    const type = f.type;

    if (type === "application/pdf" || e === "pdf") {
      parts.push({ type: "pdf", name, data: buf.toString("base64") });
    } else if ((IMAGE_TYPES as readonly string[]).includes(type) || ["jpg", "jpeg", "png", "webp", "gif"].includes(e)) {
      const media = (IMAGE_TYPES as readonly string[]).includes(type)
        ? (type as (typeof IMAGE_TYPES)[number])
        : e === "png" ? "image/png" : e === "webp" ? "image/webp" : e === "gif" ? "image/gif" : "image/jpeg";
      parts.push({ type: "image", name, media_type: media, data: buf.toString("base64") });
    } else if (e === "docx") {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer: buf });
      pushText(parts, name, value);
    } else if (e === "pptx") {
      pushText(parts, name, await pptxText(buf));
    } else if (e === "txt" || e === "md" || type.startsWith("text/")) {
      pushText(parts, name, buf.toString("utf8"));
    } else if (e === "doc" || e === "ppt") {
      throw new HttpError(400, `"${name}" is an old Office format. Save it as .docx / .pptx or PDF and try again.`);
    } else {
      throw new HttpError(400, `"${name}" isn't a supported file. Use PDF, photos (JPG/PNG), Word (.docx), PowerPoint (.pptx) or text.`);
    }
  }

  if (pasted.trim()) pushText(parts, "Pasted text", pasted);
  return parts;
}

function pushText(parts: MaterialPart[], name: string, text: string) {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) throw new HttpError(400, `No readable text was found in "${name}". If it's scanned, upload it as a PDF or photo instead.`);
  parts.push({ type: "text", name, text: clean.slice(0, MAX_TEXT) });
}

/** Text from each PowerPoint slide, in order, with speaker notes. */
async function pptxText(buf: Buffer): Promise<string> {
  const JSZip = (await import("jszip")).default;
  let zip;
  try {
    zip = await JSZip.loadAsync(buf);
  } catch {
    throw new HttpError(400, "This PowerPoint file could not be opened.");
  }
  const num = (p: string) => Number(p.match(/(\d+)\.xml$/)?.[1] ?? 0);
  const slides = Object.keys(zip.files).filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a, b) => num(a) - num(b));
  const out: string[] = [];
  for (const path of slides) {
    const xml = await zip.file(path)!.async("string");
    const text = runs(xml);
    const notesPath = `ppt/notesSlides/notesSlide${num(path)}.xml`;
    const notes = zip.file(notesPath) ? runs(await zip.file(notesPath)!.async("string")) : "";
    out.push(`--- Slide ${num(path)} ---\n${text}${notes ? `\n(Notes: ${notes})` : ""}`);
  }
  return out.join("\n\n");
}

function runs(xml: string) {
  // Each paragraph <a:p> becomes a line; text runs <a:t> are joined.
  return xml
    .split(/<\/a:p>/)
    .map((para) => Array.from(para.matchAll(/<a:t>([^<]*)<\/a:t>/g), (m) => decode(m[1])).join(""))
    .filter((l) => l.trim())
    .join("\n");
}

function decode(s: string) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
