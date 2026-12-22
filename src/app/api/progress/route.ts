import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { assertSchoolAccess } from "@/lib/school";

/**
 * What each class finds hard, from live quizzes. Teachers see their own quizzes; principals and SAAN see the school.
 * Only class totals exist here: no student names were ever stored in these tables.
 */
export const GET = route(async (req: Request) => {
  const u = await requireUser();
  const p = new URL(req.url).searchParams;
  const days = Math.min(400, Math.max(7, Number(p.get("days")) || 90));
  const params: unknown[] = [];
  const where = [`r.created_at > now() - interval '${days} days'`];
  let scope: "own" | "school" = "own";
  if (u.role === "teacher") {
    params.push(u.id);
    where.push(`r.user_id = $1`);
  } else {
    const school = Number(p.get("school")) || u.school_id;
    if (school) {
      await assertSchoolAccess(u, school);
      params.push(school);
      where.push(`r.school_id = $1`);
      scope = "school";
    } else if (u.role === "saan_admin" || u.role === "partner_admin") {
      params.push(u.id); // staff without a school: the quizzes they ran themselves in demos
      where.push(`r.user_id = $1`);
    } else throw new HttpError(403, "You don't have access to this.");
  }
  const sql = where.join(" AND ");
  const concepts = await q(
    `SELECT r.grade, r.section, r.subject, r.topic, x.concept,
       sum(x.answered)::int AS answered, sum(x.correct)::int AS correct,
       count(DISTINCT r.id)::int AS quizzes, max(r.created_at) AS last_at
     FROM quiz_run_questions x JOIN quiz_runs r ON r.id = x.run_id
     WHERE ${sql} GROUP BY r.grade, r.section, r.subject, r.topic, x.concept`,
    params,
  );
  const runs = await q(
    `SELECT r.id, r.item_id, r.title, r.grade, r.section, r.subject, r.players, r.created_at, us.name AS teacher,
       (SELECT sum(answered)::int FROM quiz_run_questions x WHERE x.run_id = r.id) AS answered,
       (SELECT sum(correct)::int FROM quiz_run_questions x WHERE x.run_id = r.id) AS correct
     FROM quiz_runs r LEFT JOIN users us ON us.id = r.user_id WHERE ${sql} ORDER BY r.created_at DESC LIMIT 60`,
    params,
  );
  return { scope, days, concepts, runs };
});
