import { q, q1 } from "@/lib/db";
import { randomCode } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { sessionByCode } from "@/lib/live";

/** Students join with only a nickname. No accounts, no personal data. */
export const POST = route(async (req: Request) => {
  const b = await body(req);
  const s = await sessionByCode(str(b.code, "Quiz code", 12));
  if (s.state === "ended") throw new HttpError(400, "This quiz has ended.");
  const nickname = str(b.nickname, "Nickname", 20).replace(/\s+/g, " ");
  const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM quiz_players WHERE session_id = $1`, [s.id]);
  if (n >= 200) throw new HttpError(400, "This quiz is full.");
  const token = randomCode(24);
  const row = await q1(
    `INSERT INTO quiz_players (session_id, nickname, token) VALUES ($1,$2,$3)
     ON CONFLICT (session_id, nickname) DO NOTHING RETURNING id`,
    [s.id, nickname, token],
  );
  if (!row) throw new HttpError(409, "Someone already has that nickname. Try another one.");
  return { token, code: s.code, nickname };
});
