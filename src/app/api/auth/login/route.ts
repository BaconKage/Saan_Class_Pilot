import { q1, q } from "@/lib/db";
import { checkPassword, startSession } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const email = str(b.email, "Email").toLowerCase();
  const password = str(b.password, "Password", 200);
  const user = await q1<{ id: number; password_hash: string }>(
    `SELECT id, password_hash FROM users WHERE email = $1`,
    [email],
  );
  if (!user || !(await checkPassword(password, user.password_hash))) {
    throw new HttpError(401, "Email or password is wrong.");
  }
  await q(`UPDATE users SET last_login = now() WHERE id = $1`, [user.id]);
  await startSession(user.id);
  return { ok: true };
});
