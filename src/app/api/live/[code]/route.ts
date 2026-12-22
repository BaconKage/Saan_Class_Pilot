import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { leaderboard, recordRun, sessionByCode } from "@/lib/live";

type Ctx = { params: Promise<{ code: string }> };

async function own(ctx: Ctx) {
  const u = await requireUser();
  const { code } = await ctx.params;
  const s = await sessionByCode(code);
  if (s.user_id !== u.id && u.role !== "saan_admin") throw new HttpError(403, "Only the teacher who started this quiz can run it.");
  return s;
}

/** Everything the panel shows. The lookups run side by side. */
async function board(s: any) {
  const questions = s.quiz.questions ?? [];
  const [players, rows, top] = await Promise.all([
    q<{ nickname: string }>(`SELECT nickname FROM quiz_players WHERE session_id = $1 ORDER BY created_at`, [s.id]),
    q<{ choice: number; n: number }>(
      `SELECT choice, count(*)::int AS n FROM quiz_answers WHERE session_id = $1 AND q_index = $2 GROUP BY choice`,
      [s.id, s.current_q],
    ),
    leaderboard(s.id),
  ]);
  let counts: number[] = [];
  let answered = 0;
  if (s.current_q >= 0) {
    const opts = questions[s.current_q]?.options?.length ?? 4;
    counts = Array.from({ length: opts }, (_, i) => rows.find((r) => r.choice === i)?.n ?? 0);
    answered = counts.reduce((a, b) => a + b, 0);
  }
  return {
    code: s.code,
    title: s.quiz_title,
    grade: s.quiz_grade,
    section: s.section,
    state: s.state,
    current_q: s.current_q,
    total: questions.length,
    question: s.current_q >= 0 ? questions[s.current_q] : null,
    players: players.map((p) => p.nickname),
    counts,
    answered,
    leaderboard: top,
  };
}

/** The panel polls this every ~1.5 s. */
export const GET = route(async (_req: Request, ctx: Ctx) => board(await own(ctx)));

/** Teacher controls: next question, reveal answer, end. Sends back the new board, so a tap needs one request, not two. */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const s = await own(ctx);
  const { action, section } = await body<{ action: string; section?: string }>(req);
  const total = (s.quiz.questions ?? []).length;
  if (action === "next") {
    const nextQ = s.current_q + 1;
    if (nextQ >= total) {
      await q(`UPDATE quiz_sessions SET state = 'ended' WHERE id = $1`, [s.id]);
      await recordRun(s.id);
    } else await q(`UPDATE quiz_sessions SET current_q = $1, state = 'question' WHERE id = $2`, [nextQ, s.id]);
  } else if (action === "reveal") {
    if (s.current_q >= 0) await q(`UPDATE quiz_sessions SET state = 'reveal' WHERE id = $1`, [s.id]);
  } else if (action === "end") {
    await q(`UPDATE quiz_sessions SET state = 'ended' WHERE id = $1`, [s.id]);
    await recordRun(s.id);
  } else if (action === "section") {
    await q(`UPDATE quiz_sessions SET section = $1 WHERE id = $2`, [/^[A-Z]$/.test(section ?? "") ? section : null, s.id]);
  } else {
    throw new HttpError(400, "Unknown action.");
  }
  return board(await sessionByCode(s.code));
});
