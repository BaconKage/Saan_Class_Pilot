import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { generate, type Kind } from "@/lib/ai";
import { assertCanGenerate } from "@/lib/school";
import { canSee } from "@/lib/access";

// Lesson generation can take 30-90 seconds. Allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const b = await body(req);
  const kind = str(b.kind, "Type") as Kind;
  if (!["lesson", "quiz", "recap"].includes(kind)) throw new HttpError(400, "Unknown type.");

  let source: any = undefined;
  let base = {
    board: str(b.board, "Board", 60, false),
    grade: str(b.grade, "Class", 20, false),
    subject: str(b.subject, "Subject", 60, false),
    language: str(b.language, "Language", 60, false) || "English",
    topic: str(b.topic, "Topic", 200, false),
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
  for (const [k, label] of [["board", "Board"], ["grade", "Class"], ["subject", "Subject"], ["topic", "Topic"]] as const) {
    if (!base[k]) throw new HttpError(400, `${label} is required.`);
  }

  await assertCanGenerate(u);

  const t0 = Date.now();
  const result = await generate({
    kind, ...base,
    notes: str(b.notes, "Notes", 600, false) || undefined,
    count: b.count ? Number(b.count) : undefined,
    source,
  });

  await q(
    `INSERT INTO usage_log (school_id, user_id, kind, model, input_tokens, output_tokens, seconds) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [u.school_id, u.id, kind, result.model, result.inputTokens, result.outputTokens, (Date.now() - t0) / 1000],
  );

  const item = await q1<{ id: number }>(
    `INSERT INTO items (school_id, user_id, kind, title, board, grade, subject, language, topic, content, test_mode)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [u.school_id, u.id, kind, String(result.content.title || base.topic).slice(0, 200), base.board, base.grade,
     base.subject, base.language, base.topic, JSON.stringify(result.content), result.testMode],
  );
  return { id: item!.id, testMode: result.testMode };
});
