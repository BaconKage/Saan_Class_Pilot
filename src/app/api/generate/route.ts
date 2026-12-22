import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { generate, type Kind } from "@/lib/ai";
import { assertCanGenerate } from "@/lib/school";
import { canSee } from "@/lib/access";
import { readMaterial, type MaterialPart } from "@/lib/material";

// Lesson generation can take 30-90 seconds (longer with big PDFs). Allow up to 5 minutes on Vercel.
export const maxDuration = 300;

/**
 * Accepts JSON, or multipart form data when the teacher attaches their own material
 * (fields as form fields, files under "files", pasted text under "pasted").
 */
export const POST = route(async (req: Request) => {
  const u = await requireUser();

  let b: Record<string, any>;
  let material: MaterialPart[] = [];
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new HttpError(413, "The files are too large. Keep the total under 4 MB: upload fewer pages or photos.");
    }
    b = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
    const files = form.getAll("files").filter((v): v is File => typeof v !== "string" && v.size > 0);
    material = await readMaterial(files, String(form.get("pasted") ?? ""));
    if (!material.length) throw new HttpError(400, "Attach a file or paste some text first.");
  } else {
    b = await body(req);
  }

  const kind = str(b.kind, "Type") as Kind;
  if (!["lesson", "quiz", "recap", "paper"].includes(kind)) throw new HttpError(400, "Unknown type.");

  let source: any = undefined;
  let base = {
    board: str(b.board, "Board", 60, false),
    grade: str(b.grade, "Class", 20, false),
    subject: str(b.subject, "Subject", 60, false),
    language: str(b.language, "Language", 60, false) || "English",
    topic: str(b.topic, "Topic", 900, false), // a paper can cover many chapters
  };

  // "Make a quiz / recap from this lesson"
  if (b.from_item_id) {
    const item = await q1<any>(`SELECT * FROM items WHERE id = $1`, [Number(b.from_item_id)]);
    if (!item || !canSee(u, item)) throw new HttpError(404, "Lesson not found.");
    source = item.content;
    base = {
      board: item.board, grade: item.grade, subject: item.subject,
      language: base.language || item.language, topic: item.topic,
    };
  }
  // With material, the topic is optional: the AI takes it from the material.
  const sourceName = material.map((m) => m.name).join(", ").slice(0, 300) || null;
  if (!base.topic && material.length) base.topic = "";
  const required = [["board", "Board"], ["grade", "Class"], ["subject", "Subject"], ...(material.length ? [] : [["topic", "Topic"]])] as const;
  for (const [k, label] of required) {
    if (!base[k as keyof typeof base]) throw new HttpError(400, `${label} is required.`);
  }

  await assertCanGenerate(u);

  const t0 = Date.now();
  const result = await generate({
    kind, ...base,
    book: str(b.book, "Book", 200, false) || undefined,
    notes: str(b.notes, "Notes", 600, false) || undefined,
    count: b.count ? Number(b.count) : undefined,
    source,
    material,
  });

  await q(
    `INSERT INTO usage_log (school_id, user_id, kind, model, input_tokens, output_tokens, seconds, grade, subject) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [u.school_id, u.id, kind, result.model, result.inputTokens, result.outputTokens, (Date.now() - t0) / 1000, base.grade, base.subject],
  );

  const title = String(result.content.title || base.topic || sourceName || "Lesson").slice(0, 200);
  const item = await q1<{ id: number }>(
    `INSERT INTO items (school_id, user_id, kind, title, board, grade, subject, language, topic, content, test_mode, source_name)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [u.school_id, u.id, kind, title, base.board, base.grade, base.subject, base.language,
     base.topic || title, JSON.stringify(result.content), result.testMode, sourceName],
  );
  return { id: item!.id, testMode: result.testMode };
});
