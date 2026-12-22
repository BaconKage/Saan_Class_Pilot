import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { schoolScope } from "@/lib/school";

type Ctx = { params: Promise<{ id: string }> };

/** Mark a report as done, or open it again. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const u = await requireUser(["saan_admin", "partner_admin"]);
  const id = Number((await ctx.params).id);
  const scope = schoolScope(u);
  const found = Number.isInteger(id)
    ? await q1(
        `SELECT r.id FROM mistake_reports r LEFT JOIN schools s ON s.id = r.school_id WHERE ${scope.where} AND r.id = $${scope.params.length + 1}`,
        [...scope.params, id],
      )
    : null;
  if (!found) throw new HttpError(404, "Report not found.");
  const b = await body(req);
  if (typeof b.done !== "boolean") throw new HttpError(400, "Say whether the report is done.");
  await q(`UPDATE mistake_reports SET done_at = ${b.done ? "now()" : "NULL"} WHERE id = $1`, [id]);
  return { ok: true };
});
