import { q, q1 } from "@/lib/db";
import { randomCode, requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { purgeOldSessions } from "@/lib/live";
import { canSee } from "@/lib/access";

/** Teacher starts a live quiz from a saved quiz. Returns a 6-digit code students type on their phones. */
export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const b = await body(req);
  const item = await q1<any>(`SELECT * FROM items WHERE id = $1`, [Number(b.item_id)]);
  if (!item || !canSee(u, item) || item.kind !== "quiz") throw new HttpError(404, "Quiz not found.");
  await purgeOldSessions();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode(6, "0123456789");
    const row = await q1<{ code: string }>(
      `INSERT INTO quiz_sessions (code, item_id, user_id, school_id) VALUES ($1,$2,$3,$4)
       ON CONFLICT (code) DO NOTHING RETURNING code`,
      [code, item.id, u.id, u.school_id],
    );
    if (row) return { code: row.code };
  }
  throw new HttpError(500, "Could not create a quiz code. Please try again.");
});
