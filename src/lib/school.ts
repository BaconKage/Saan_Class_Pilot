import "server-only";
import { q, q1 } from "./db";
import { HttpError } from "./http";
import type { SessionUser } from "./auth";

export interface Brand {
  app_name: string;
  partner_name: string;
  brand_color: string;
  logo_url: string | null;
}

export const DEFAULT_BRAND: Brand = {
  app_name: "SAAN ClassPilot",
  partner_name: "SAAN",
  brand_color: "#0f766e",
  logo_url: null,
};

function toBrand(p: any): Brand {
  if (!p) return DEFAULT_BRAND;
  return {
    app_name: p.app_name || DEFAULT_BRAND.app_name,
    partner_name: p.name || DEFAULT_BRAND.partner_name,
    brand_color: p.brand_color || DEFAULT_BRAND.brand_color,
    logo_url: p.logo_url || null,
  };
}

/** Branding by web address: a partner's own domain shows their name and colour on the login page. */
export async function brandForHost(host: string | null): Promise<Brand> {
  if (!host) return DEFAULT_BRAND;
  const h = host.split(":")[0].toLowerCase();
  return toBrand(await q1(`SELECT * FROM partners WHERE lower(domain) = $1`, [h]));
}

/** Branding for a signed-in user: their school's partner (or their own partner). */
export async function brandForUser(u: SessionUser): Promise<Brand> {
  if (u.partner_id) return toBrand(await q1(`SELECT * FROM partners WHERE id = $1`, [u.partner_id]));
  if (u.school_id) {
    return toBrand(
      await q1(`SELECT p.* FROM schools s JOIN partners p ON p.id = s.partner_id WHERE s.id = $1`, [u.school_id]),
    );
  }
  return DEFAULT_BRAND;
}

export async function getSchool(id: number | null) {
  if (!id) return null;
  return q1(`SELECT * FROM schools WHERE id = $1`, [id]);
}

/** Why a school can't use the AI right now, or null if it can. */
export function schoolBlock(s: any): string | null {
  if (!s) return null;
  if (s.status === "paused") return "Your school's ClassPilot access is paused. Please contact SAAN.";
  if (s.pilot_ends) {
    const end = new Date(s.pilot_ends);
    end.setHours(23, 59, 59, 999);
    if (end.getTime() < Date.now()) return "Your school's pilot period has ended. Please contact SAAN to continue.";
  }
  return null;
}

export async function assertCanGenerate(u: SessionUser) {
  if (!u.school_id) return; // SAAN / partner staff can generate for demos
  const s = await getSchool(u.school_id);
  const block = schoolBlock(s);
  if (block) throw new HttpError(403, block);
  const limit = Number(s?.daily_limit ?? process.env.DEFAULT_DAILY_LIMIT ?? 60);
  const [{ n }] = await q<{ n: string }>(
    `SELECT count(*)::text AS n FROM usage_log WHERE school_id = $1 AND created_at > now() - interval '1 day'`,
    [u.school_id],
  );
  if (Number(n) >= limit) {
    throw new HttpError(429, `Your school has used today's ${limit} AI generations. The limit resets over the next 24 hours.`);
  }
}

/** Which schools an admin may manage. Returns null for "all". */
export function schoolScope(u: SessionUser): { where: string; params: unknown[] } {
  if (u.role === "saan_admin") return { where: "TRUE", params: [] };
  if (u.role === "partner_admin") return { where: "s.partner_id = $1", params: [u.partner_id] };
  if (u.role === "school_admin") return { where: "s.id = $1", params: [u.school_id] };
  throw new HttpError(403, "You don't have access to this.");
}

export async function assertSchoolAccess(u: SessionUser, schoolId: number) {
  if (u.role === "saan_admin") return;
  if (u.role === "school_admin" && u.school_id === schoolId) return;
  if (u.role === "partner_admin") {
    const s = await q1(`SELECT id FROM schools WHERE id = $1 AND partner_id = $2`, [schoolId, u.partner_id]);
    if (s) return;
  }
  throw new HttpError(403, "You don't have access to this school.");
}
