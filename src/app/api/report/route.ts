import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { assertSchoolAccess } from "@/lib/school";

/** Monthly usage report for a school (principals, partners, SAAN). Months are counted in Indian time. */
export const GET = route(async (req: Request) => {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const p = new URL(req.url).searchParams;
  const schoolId = Number(p.get("school")) || u.school_id;
  if (!schoolId) throw new HttpError(400, "Choose a school.");
  await assertSchoolAccess(u, schoolId);
  const month = p.get("month") ?? "";
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new HttpError(400, "Choose a month.");
  const from = `${month}-01`;
  const inMonth = (c: string) =>
    `${c} >= ($2::date::timestamp AT TIME ZONE 'Asia/Kolkata') AND ${c} < (($2::date + interval '1 month') AT TIME ZONE 'Asia/Kolkata')`;
  const args = [schoolId, from];
  const school = await q1(`SELECT id, name, city, board FROM schools WHERE id = $1`, [schoolId]);
  if (!school) throw new HttpError(404, "School not found.");

  const [teachers, byKind, bySubject, byDay, runs, concepts] = [
    await q<any>(
      `SELECT us.id, us.name, us.role,
         (SELECT count(*)::int FROM usage_log l WHERE l.user_id = us.id AND l.school_id = $1 AND l.kind = 'lesson' AND ${inMonth("l.created_at")}) AS lessons,
         (SELECT count(*)::int FROM usage_log l WHERE l.user_id = us.id AND l.school_id = $1 AND l.kind = 'quiz' AND ${inMonth("l.created_at")}) AS quizzes,
         (SELECT count(*)::int FROM usage_log l WHERE l.user_id = us.id AND l.school_id = $1 AND l.kind = 'recap' AND ${inMonth("l.created_at")}) AS recaps,
         (SELECT count(*)::int FROM usage_log l WHERE l.user_id = us.id AND l.school_id = $1 AND l.kind = 'paper' AND ${inMonth("l.created_at")}) AS papers,
         (SELECT count(*)::int FROM quiz_runs r WHERE r.user_id = us.id AND r.school_id = $1 AND ${inMonth("r.created_at")}) AS live
       FROM users us WHERE us.school_id = $1 ORDER BY us.name`,
      args,
    ),
    await q(`SELECT kind, count(*)::int AS n FROM usage_log l WHERE school_id = $1 AND ${inMonth("l.created_at")} GROUP BY kind`, args),
    await q(
      `SELECT COALESCE(subject, 'Not recorded') AS subject, count(*)::int AS n FROM usage_log l
       WHERE school_id = $1 AND ${inMonth("l.created_at")} GROUP BY 1 ORDER BY n DESC, 1 LIMIT 12`,
      args,
    ),
    await q(
      `SELECT extract(day FROM l.created_at AT TIME ZONE 'Asia/Kolkata')::int AS day, count(*)::int AS n FROM usage_log l
       WHERE school_id = $1 AND ${inMonth("l.created_at")} GROUP BY 1 ORDER BY 1`,
      args,
    ),
    await q1(
      `SELECT count(*)::int AS runs, COALESCE(sum(players), 0)::int AS players FROM quiz_runs r WHERE school_id = $1 AND ${inMonth("r.created_at")}`,
      args,
    ),
    await q(
      `SELECT r.grade, r.section, r.subject, r.topic, x.concept, sum(x.answered)::int AS answered, sum(x.correct)::int AS correct
       FROM quiz_run_questions x JOIN quiz_runs r ON r.id = x.run_id
       WHERE r.school_id = $1 AND ${inMonth("r.created_at")} GROUP BY 1,2,3,4,5`,
      args,
    ),
  ];
  return { school, month, teachers, byKind, bySubject, byDay, runs, concepts };
});
