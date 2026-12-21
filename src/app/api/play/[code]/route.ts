import { q, q1 } from "@/lib/db";
import { body, HttpError, route } from "@/lib/http";
import { leaderboard, sessionByCode } from "@/lib/live";

type Ctx = { params: Promise<{ code: string }> };

async function player(sessionId: number, token: string | null) {
  if (!token) throw new HttpError(401, "Please join the quiz first.");
  const p = await q1<{ id: number; nickname: string }>(
    `SELECT id, nickname FROM quiz_players WHERE session_id = $1 AND token = $2`,
    [sessionId, token],
  );
  if (!p) throw new HttpError(401, "Please join the quiz first.");
  return p;
}

/** A student's phone polls this. The correct answer is only sent after the teacher reveals it. */
export const GET = route(async (req: Request, ctx: Ctx) => {
  const { code } = await ctx.params;
  const s = await sessionByCode(code);
  const p = await player(s.id, new URL(req.url).searchParams.get("token"));
  const questions = s.quiz.questions ?? [];
  const qq = s.current_q >= 0 ? questions[s.current_q] : null;
  const mine = await q<{ q_index: number; choice: number; correct: boolean }>(
    `SELECT q_index, choice, correct FROM quiz_answers WHERE player_id = $1`,
    [p.id],
  );
  const current = mine.find((a) => a.q_index === s.current_q);
  const showAnswer = s.state === "reveal" || s.state === "ended";
  return {
    nickname: p.nickname,
    title: s.quiz_title,
    state: s.state,
    q_index: s.current_q,
    total: questions.length,
    question: qq ? { question: qq.question, options: qq.options } : null,
    my_choice: current?.choice ?? null,
    answer_index: showAnswer && qq ? qq.answer_index : null,
    explanation: showAnswer && qq ? qq.explanation : null,
    score: mine.filter((a) => a.correct).length,
    leaderboard: s.state === "ended" ? await leaderboard(s.id, 5) : null,
  };
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const { code } = await ctx.params;
  const s = await sessionByCode(code);
  const b = await body<{ token: string; q_index: number; choice: number }>(req);
  const p = await player(s.id, b.token);
  if (s.state !== "question" || Number(b.q_index) !== s.current_q) {
    throw new HttpError(400, "Answers for this question are closed.");
  }
  const qq = (s.quiz.questions ?? [])[s.current_q];
  const choice = Number(b.choice);
  if (!qq || !(choice >= 0 && choice < qq.options.length)) throw new HttpError(400, "Invalid answer.");
  await q(
    `INSERT INTO quiz_answers (session_id, player_id, q_index, choice, correct) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (player_id, q_index) DO NOTHING`,
    [s.id, p.id, s.current_q, choice, choice === qq.answer_index],
  );
  return { ok: true };
});
