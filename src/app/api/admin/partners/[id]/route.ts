import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, route } from "@/lib/http";
import { partnerFields } from "@/lib/partners";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireUser(["saan_admin"]);
  const id = Number((await ctx.params).id);
  const f = partnerFields(await body(req));
  const partner = await q1(
    `UPDATE partners SET name=$1, app_name=$2, brand_color=$3, logo_url=$4, domain=$5 WHERE id=$6 RETURNING *`,
    [f.name, f.app_name, f.brand_color, f.logo_url, f.domain, id],
  );
  return { partner };
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  await requireUser(["saan_admin"]);
  await q(`DELETE FROM partners WHERE id = $1`, [Number((await ctx.params).id)]);
  return { ok: true };
});
