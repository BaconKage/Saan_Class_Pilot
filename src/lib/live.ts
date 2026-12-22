import "server-only";
import { q, q1 } from "./db";
import { HttpError } from "./http";

export async function sessionByCode(code: string) {
  const s = await q1<any>(
    `SELECT qs.*, i.content AS quiz, i.title AS quiz_title, i.grade AS quiz_grade FROM quiz_sessions qs JOIN items i ON i.id = qs.item_id
     WHERE qs.code = $1 AND qs.created_at > now() - interval '8 hours'`,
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

/**
 * Keep the class result of a finished quiz: how many answered and how many were right, per question.
 * Nothing that identifies a student is copied. Safe to call twice; the first call wins.
 */
export async function recordRun(sessionId: number) {
  const s = await q1<any>(`UPDATE quiz_sessions SET recorded = true WHERE id = $1 AND NOT recorded RETURNING *`, [sessionId]);
  if (!s) return;
  const rows = await q<{ q_index: number; answered: number; correct: number }>(
    `SELECT q_index, count(*)::int AS answered, sum(CASE WHEN correct THEN 1 ELSE 0 END)::int AS correct
     FROM quiz_answers WHERE session_id = $1 GROUP BY q_index ORDER BY q_index`,
    [sessionId],
  );
  if (!rows.length) return; // nobody answered: nothing to report
  const item = await q1<any>(`SELECT * FROM items WHERE id = $1`, [s.item_id]);
  if (!item) return;
  const run = await q1<{ id: number }>(
    `INSERT INTO quiz_runs (school_id, user_id, item_id, title, grade, section, subject, topic, players, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,(SELECT count(*)::int FROM quiz_players WHERE session_id = $9),$10) RETURNING id`,
    [s.school_id, s.user_id, item.id, item.title, item.grade, s.section, item.subject, item.topic, sessionId, s.created_at],
  );
  for (const r of rows) {
    const qq = item.content?.questions?.[r.q_index];
    if (!qq) continue;
    await q(
      `INSERT INTO quiz_run_questions (run_id, q_index, concept, question, answered, correct) VALUES ($1,$2,$3,$4,$5,$6)`,
      [run!.id, r.q_index, String(qq.concept || item.topic || item.title).slice(0, 120), String(qq.question ?? "").slice(0, 500), r.answered, r.correct],
    );
  }
}

/**
 * DPDP: student quiz data (nicknames, answers) is deleted within 24 hours. A quiz is removed 8 hours after it starts,
 * whenever anyone uses the app and by the twice-daily job in vercel.json, so nothing survives a full day.
 */
export const KEEP_HOURS = 8;
export async function purgeOldSessions() {
  const old = `created_at < now() - interval '${KEEP_HOURS} hours'`;
  for (const s of await q<{ id: number }>(`SELECT id FROM quiz_sessions WHERE ${old} AND NOT recorded`)) await recordRun(s.id);
  await q(`DELETE FROM quiz_sessions WHERE ${old}`);
  await q(`DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'`);
}

let lastPurge = 0;
/** Cheap enough to call from busy routes: runs at most every 30 minutes per server. */
export async function purgeSometimes() {
  if (Date.now() - lastPurge < 30 * 60_000) return;
  lastPurge = Date.now();
  await purgeOldSessions().catch((e) => console.error("purge failed", e));
}
