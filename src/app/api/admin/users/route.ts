import { q1 } from "@/lib/db";
import { hashPassword, requireUser, tempPassword, type Role } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";
import { assertSchoolAccess } from "@/lib/school";

/**
 * Add a person and get a one-time temporary password to hand to them.
 * - School principals add teachers.
 * - SAAN/partners add principals or teachers to a school.
 * - SAAN adds partner admins and other SAAN admins.
 */
export const POST = route(async (req: Request) => {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const b = await body(req);
  const role = str(b.role, "Role", 20) as Role;
  const name = str(b.name, "Name", 80);
  const email = str(b.email, "Email", 120).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Please enter a valid email address.");

  let schoolId: number | null = null;
  let partnerId: number | null = null;
  if (role === "teacher" || role === "school_admin") {
    schoolId = u.role === "school_admin" ? u.school_id : Number(b.school_id);
    if (!schoolId) throw new HttpError(400, "Choose a school.");
    await assertSchoolAccess(u, schoolId);
  } else if (role === "partner_admin") {
    if (u.role !== "saan_admin") throw new HttpError(403, "Only SAAN can add partner admins.");
    partnerId = Number(b.partner_id);
    if (!partnerId) throw new HttpError(400, "Choose a partner.");
  } else if (role === "saan_admin") {
    if (u.role !== "saan_admin") throw new HttpError(403, "Only SAAN can add SAAN admins.");
  } else {
    throw new HttpError(400, "Unknown role.");
  }

  if (await q1(`SELECT id FROM users WHERE email = $1`, [email])) {
    throw new HttpError(409, "Someone with this email already has an account.");
  }
  const password = tempPassword();
  const user = await q1(
    `INSERT INTO users (school_id, partner_id, role, name, email, password_hash)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, name, email, role`,
    [schoolId, partnerId, role, name, email, await hashPassword(password)],
  );
  return { user, temp_password: password };
});
