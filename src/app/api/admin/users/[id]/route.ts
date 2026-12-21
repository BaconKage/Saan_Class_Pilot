import { q, q1 } from "@/lib/db";
import { hashPassword, requireUser, tempPassword } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { assertSchoolAccess } from "@/lib/school";

type Ctx = { params: Promise<{ id: string }> };

async function target(ctx: Ctx) {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const id = Number((await ctx.params).id);
  const t = await q1<any>(`SELECT id, school_id, partner_id, role FROM users WHERE id = $1`, [id]);
  if (!t) throw new HttpError(404, "User not found.");
  if (t.id === u.id) throw new HttpError(400, "You can't do this to your own account here.");
  if (u.role !== "saan_admin") {
    if (!t.school_id) throw new HttpError(403, "You don't have access to this user.");
    await assertSchoolAccess(u, t.school_id);
    if (u.role === "school_admin" && t.role !== "teacher") throw new HttpError(403, "Principals can only manage teachers.");
  }
  return t;
}

/** Reset password: returns a new temporary password. */
export const PATCH = route(async (_req: Request, ctx: Ctx) => {
  const t = await target(ctx);
  const password = tempPassword();
  await q(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await hashPassword(password), t.id]);
  return { temp_password: password };
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const t = await target(ctx);
  await q(`DELETE FROM users WHERE id = $1`, [t.id]);
  return { ok: true };
});
