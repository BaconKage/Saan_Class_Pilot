import { q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { partnerFields } from "@/lib/partners";

/** SAAN adds a white-label partner: its own app name, colour, logo and web address. */
export const POST = route(async (req: Request) => {
  await requireUser(["saan_admin"]);
  const f = partnerFields(await body(req));
  if (f.domain && (await q1(`SELECT id FROM partners WHERE domain = $1`, [f.domain]))) {
    throw new HttpError(409, "Another partner already uses this domain.");
  }
  const partner = await q1(
    `INSERT INTO partners (name, app_name, brand_color, logo_url, domain) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [f.name, f.app_name, f.brand_color, f.logo_url, f.domain],
  );
  return { partner };
});
