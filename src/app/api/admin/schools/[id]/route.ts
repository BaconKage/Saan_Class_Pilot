import { q, q1 } from "@/lib/db";
import { randomCode, requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { assertSchoolAccess } from "@/lib/school";

type Ctx = { params: Promise<{ id: string }> };

/** Teachers and principals of one school. */
export const GET = route(async (_req: Request, ctx: Ctx) => {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const id = Number((await ctx.params).id);
  await assertSchoolAccess(u, id);
  const users = await q(
    `SELECT us.id, us.name, us.email, us.role, us.created_at, us.last_login,
       (SELECT count(*)::int FROM items i WHERE i.user_id = us.id) AS items,
       (SELECT max(created_at) FROM usage_log l WHERE l.user_id = us.id) AS last_generated
     FROM users us WHERE us.school_id = $1 ORDER BY us.role, us.name`,
    [id],
  );
  return { users };
});

/** Pause/resume, extend the pilot, change the daily limit, or issue a new join code. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const id = Number((await ctx.params).id);
  await assertSchoolAccess(u, id);
  const b = await body(req);
  const staff = u.role !== "school_admin"; // principals can only rotate the join code
  if (staff && (b.status === "active" || b.status === "paused")) {
    await q(`UPDATE schools SET status = $1 WHERE id = $2`, [b.status, id]);
  }
  if (staff && "pilot_ends" in b) {
    const v = b.pilot_ends ? String(b.pilot_ends) : null;
    if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new HttpError(400, "Pilot end date must be YYYY-MM-DD.");
    await q(`UPDATE schools SET pilot_ends = $1 WHERE id = $2`, [v, id]);
  }
  if (staff && "daily_limit" in b) {
    await q(`UPDATE schools SET daily_limit = $1 WHERE id = $2`, [b.daily_limit ? Number(b.daily_limit) : null, id]);
  }
  if (u.role === "saan_admin" && "partner_id" in b) {
    await q(`UPDATE schools SET partner_id = $1 WHERE id = $2`, [b.partner_id ? Number(b.partner_id) : null, id]);
  }
  if (b.new_code) {
    const s = await q1<{ join_code: string }>(`SELECT join_code FROM schools WHERE id = $1`, [id]);
    const prefix = s!.join_code.split("-")[0];
    await q(`UPDATE schools SET join_code = $1 WHERE id = $2`, [`${prefix}-${randomCode(4)}`, id]);
  }
  return { school: await q1(`SELECT * FROM schools WHERE id = $1`, [id]) };
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  await requireUser(["saan_admin"]);
  const id = Number((await ctx.params).id);
  await q(`DELETE FROM schools WHERE id = $1`, [id]);
  return { ok: true };
});
