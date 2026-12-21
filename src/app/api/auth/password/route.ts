import { q, q1 } from "@/lib/db";
import { checkPassword, hashPassword, requireUser } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";

export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const b = await body(req);
  const current = str(b.current, "Current password");
  const next = str(b.next, "New password");
  if (next.length < 8) throw new HttpError(400, "New password must be at least 8 characters.");
  const row = await q1<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1`, [u.id]);
  if (!row || !(await checkPassword(current, row.password_hash))) throw new HttpError(400, "Current password is wrong.");
  await q(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await hashPassword(next), u.id]);
  return { ok: true };
});
