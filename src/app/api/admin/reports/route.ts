import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { schoolScope } from "@/lib/school";

/** Mistakes teachers reported: all of them for SAAN, their own schools' for a partner. */
export const GET = route(async (req: Request) => {
  const u = await requireUser(["saan_admin", "partner_admin"]);
  const scope = schoolScope(u);
  const done = new URL(req.url).searchParams.get("done") === "1";
  const from = `FROM mistake_reports r LEFT JOIN schools s ON s.id = r.school_id LEFT JOIN users us ON us.id = r.user_id WHERE ${scope.where}`;
  const [reports, [{ open }]] = await Promise.all([
    q(
      `SELECT r.id, r.item_id, r.kind, r.title, r.board, r.grade, r.subject, r.language, r.place, r.reason, r.note, r.excerpt,
         r.created_at, r.done_at, us.name AS teacher, s.name AS school
       ${from} AND r.done_at IS ${done ? "NOT NULL" : "NULL"} ORDER BY r.created_at DESC, r.id DESC LIMIT 100`,
      scope.params,
    ),
    q<{ open: number }>(`SELECT count(*)::int AS open ${from} AND r.done_at IS NULL`, scope.params),
  ]);
  return { reports, open };
});
