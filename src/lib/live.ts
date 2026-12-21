import "server-only";
import { q, q1 } from "./db";
import { HttpError } from "./http";

export async function sessionByCode(code: string) {
  const s = await q1<any>(
    `SELECT qs.*, i.content AS quiz, i.title AS quiz_title FROM quiz_sessions qs JOIN items i ON i.id = qs.item_id
     WHERE qs.code = $1 AND qs.created_at > now() - interval '24 hours'`,
    [String(code).replace(/\D/g, "")],
  );
  if (!s) throw new HttpError(404, "Quiz not found or it has expired. Check the code on the board.");
  return s;
}

export async function leaderboard(sessionId: number, limit = 10) {
  return q<{ nickname: string; score: number }>(
    `SELECT p.nickname, COALESCE(SUM(CASE WHEN a.correct THEN 1 ELSE 0 END), 0)::int AS score
     FROM quiz_players p LEFT JOIN quiz_answers a ON a.player_id = p.id
     WHERE p.session_id = $1 GROUP BY p.id, p.nickname ORDER BY score DESC, MIN(a.created_at) ASC NULLS LAST LIMIT $2`,
    [sessionId, limit],
  );
}

/** DPDP: student quiz data (nicknames, answers) is deleted after 24 hours. */
export async function purgeOldSessions() {
  await q(`DELETE FROM quiz_sessions WHERE created_at < now() - interval '24 hours'`);
}
