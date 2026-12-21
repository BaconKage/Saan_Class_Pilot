import { q1 } from "@/lib/db";
import { randomCode, requireUser } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";

/** SAAN or a partner adds a pilot school. The school gets a join code for its teachers. */
export const POST = route(async (req: Request) => {
  const u = await requireUser(["saan_admin", "partner_admin"]);
  const b = await body(req);
  const name = str(b.name, "School name", 120);
  const partnerId = u.role === "partner_admin" ? u.partner_id : b.partner_id ? Number(b.partner_id) : null;
  const pilotEnds = str(b.pilot_ends, "Pilot end date", 10, false) || null;
  if (pilotEnds && !/^\d{4}-\d{2}-\d{2}$/.test(pilotEnds)) throw new HttpError(400, "Pilot end date must be YYYY-MM-DD.");
  const limit = b.daily_limit ? Number(b.daily_limit) : null;
  const prefix = name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  for (let i = 0; i < 8; i++) {
    const code = `${prefix}-${randomCode(4)}`;
    const row = await q1(
      `INSERT INTO schools (partner_id, name, city, board, join_code, pilot_ends, daily_limit)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (join_code) DO NOTHING RETURNING *`,
      [partnerId, name, str(b.city, "City", 80, false) || null, str(b.board, "Board", 60, false) || null, code, pilotEnds, limit],
    );
    if (row) return { school: row };
  }
  throw new HttpError(500, "Could not create a join code. Please try again.");
});
