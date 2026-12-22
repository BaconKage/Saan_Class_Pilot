import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { canSee } from "@/lib/access";
import { NOTE_MAX, REASONS, REPORTS_PER_DAY, reportPlaces, wholeText } from "@/lib/mistakes";

type Ctx = { params: Promise<{ id: string }> };

/** A teacher reports a mistake in something they can see. The copy of the text is made here, not taken from the browser. */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const u = await requireUser();
  const id = Number((await ctx.params).id);
  const item = Number.isInteger(id) ? await q1<any>(`SELECT * FROM items WHERE id = $1`, [id]) : null;
  if (!item || !canSee(u, item)) throw new HttpError(404, "Not found.");

  const b = await body(req);
  const reason = String(b.reason ?? "");
  if (!Object.hasOwn(REASONS, reason)) throw new HttpError(400, "Choose what is wrong.");
  const note = str(b.note, "Your note", NOTE_MAX, false);
  if (reason === "other" && !note) throw new HttpError(400, "Write a few words about what is wrong.");

  const place = b.place === null || b.place === undefined || b.place === "" ? null : Number(b.place);
  const at = place === null ? null : reportPlaces(item.kind, item.content, item.language).find((p) => p.n === place);
  if (place !== null && !at) throw new HttpError(400, "That slide or question is not there any more. Reload the page and try again.");

  const [{ n }] = await q<{ n: number }>(
    `SELECT count(*)::int AS n FROM mistake_reports WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [u.id],
  );
  if (n >= REPORTS_PER_DAY) throw new HttpError(429, `You have sent ${REPORTS_PER_DAY} reports today. Please send the rest tomorrow.`);

  await q(
    `INSERT INTO mistake_reports (school_id, user_id, item_id, kind, title, board, grade, subject, language, place, reason, note, excerpt)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      item.school_id ?? u.school_id, u.id, item.id, item.kind, item.title, item.board, item.grade, item.subject, item.language,
      place, reason, note || null, (at ? at.text : wholeText(item.kind, item.content)) || null,
    ],
  );
  return { ok: true };
});
