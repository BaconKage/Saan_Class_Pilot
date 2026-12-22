import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { estimateUsd, aiConfigured, MODEL } from "@/lib/ai";
import { schoolScope, schoolBlock } from "@/lib/school";

export const GET = route(async () => {
  const u = await requireUser(["saan_admin", "partner_admin", "school_admin"]);
  const scope = schoolScope(u);
  const schools = await q<any>(
    `SELECT s.*, p.name AS partner_name,
       (SELECT count(*)::int FROM users x WHERE x.school_id = s.id) AS user_count,
       (SELECT count(*)::int FROM usage_log l WHERE l.school_id = s.id AND l.created_at > now() - interval '1 day') AS gens_today,
       (SELECT count(*)::int FROM usage_log l WHERE l.school_id = s.id AND l.created_at > now() - interval '30 days') AS gens_30d,
       (SELECT COALESCE(sum(input_tokens),0)::int FROM usage_log l WHERE l.school_id = s.id AND l.created_at > now() - interval '30 days') AS in_30d,
       (SELECT COALESCE(sum(output_tokens),0)::int FROM usage_log l WHERE l.school_id = s.id AND l.created_at > now() - interval '30 days') AS out_30d,
       (SELECT count(DISTINCT user_id)::int FROM usage_log l WHERE l.school_id = s.id AND l.created_at > now() - interval '7 days') AS active_teachers_7d
     FROM schools s LEFT JOIN partners p ON p.id = s.partner_id WHERE ${scope.where} ORDER BY s.created_at DESC`,
    scope.params,
  );
  const defaultLimit = Number(process.env.DEFAULT_DAILY_LIMIT ?? 60);
  for (const s of schools) {
    s.cost_30d_usd = Number(estimateUsd(MODEL, s.in_30d, s.out_30d).toFixed(2));
    s.blocked = schoolBlock(s);
    s.effective_limit = s.daily_limit ?? defaultLimit;
  }
  const partners =
    u.role === "saan_admin" ? await q(`SELECT * FROM partners ORDER BY name`) : [];
  const recent = await q(
    `SELECT l.kind, l.created_at, l.seconds, us.name AS teacher, s.name AS school
     FROM usage_log l LEFT JOIN users us ON us.id = l.user_id LEFT JOIN schools s ON s.id = l.school_id
     WHERE ${u.role === "saan_admin" ? "TRUE" : `l.school_id IN (SELECT s.id FROM schools s WHERE ${scope.where})`}
     ORDER BY l.created_at DESC LIMIT 25`,
    scope.params,
  );
  // The AI bill includes what SAAN staff make while testing and demonstrating, which no school row shows.
  let staff = { gens: 0, cost_usd: 0 };
  if (u.role === "saan_admin") {
    const [x] = await q<any>(
      `SELECT count(*)::int AS gens, COALESCE(sum(input_tokens),0)::int AS i, COALESCE(sum(output_tokens),0)::int AS o
       FROM usage_log WHERE school_id IS NULL AND created_at > now() - interval '30 days'`,
    );
    staff = { gens: x.gens, cost_usd: Number(estimateUsd(MODEL, x.i, x.o).toFixed(2)) };
  }
  return { staff, role: u.role, schools, partners, recent, ai: { configured: aiConfigured(), model: MODEL }, defaultLimit };
});
