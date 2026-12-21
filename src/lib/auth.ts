import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { q1 } from "./db";
import { HttpError } from "./http";

export type Role = "saan_admin" | "partner_admin" | "school_admin" | "teacher";

export interface SessionUser {
  id: number;
  role: Role;
  name: string;
  email: string;
  school_id: number | null;
  partner_id: number | null;
}

const COOKIE = "cp_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days: teachers stay signed in on the classroom panel

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.VERCEL) throw new Error("AUTH_SECRET is not set in Vercel environment variables.");
    return new TextEncoder().encode("local-dev-secret-not-for-production");
  }
  return new TextEncoder().encode(s);
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function checkPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function startSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!uid) return null;
    return await q1<SessionUser>(
      `SELECT id, role, name, email, school_id, partner_id FROM users WHERE id = $1`,
      [uid],
    );
  } catch {
    return null;
  }
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Please sign in.");
  if (roles && !roles.includes(u.role)) throw new HttpError(403, "You don't have access to this.");
  return u;
}

/** Random, readable codes (no 0/O/1/I). */
export function randomCode(len: number, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function tempPassword() {
  return randomCode(4) + "-" + randomCode(4, "23456789");
}
