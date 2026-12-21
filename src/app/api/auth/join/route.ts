import { q1 } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { schoolBlock } from "@/lib/school";

/** A teacher joins their school with the school's join code. No admin work needed. */
export const POST = route(async (req: Request) => {
  const b = await body(req);
  const code = str(b.code, "School code", 20).toUpperCase().replace(/\s+/g, "");
  const name = str(b.name, "Name", 80);
  const email = str(b.email, "Email", 120).toLowerCase();
  const password = str(b.password, "Password", 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Please enter a valid email address.");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");

  const school = await q1<any>(`SELECT * FROM schools WHERE join_code = $1`, [code]);
  if (!school) throw new HttpError(404, "That school code was not found. Check it with your principal or SAAN.");
  const block = schoolBlock(school);
  if (block) throw new HttpError(403, block);

  const exists = await q1(`SELECT id FROM users WHERE email = $1`, [email]);
  if (exists) throw new HttpError(409, "An account with this email already exists. Please sign in instead.");

  const user = await q1<{ id: number }>(
    `INSERT INTO users (school_id, role, name, email, password_hash) VALUES ($1, 'teacher', $2, $3, $4) RETURNING id`,
    [school.id, name, email, await hashPassword(password)],
  );
  await startSession(user!.id);
  return { ok: true };
});
