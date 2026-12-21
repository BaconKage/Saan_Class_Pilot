import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async (req: Request) => {
  const u = await requireUser();
  const scope = new URL(req.url).searchParams.get("scope") === "school" ? "school" : "mine";
  const cols = `i.id, i.kind, i.title, i.board, i.grade, i.subject, i.language, i.topic, i.shared, i.test_mode, i.created_at, us.name AS author`;
  const items =
    scope === "school" && u.school_id
      ? await q(
          `SELECT ${cols} FROM items i LEFT JOIN users us ON us.id = i.user_id
           WHERE i.school_id = $1 AND (i.shared OR i.user_id = $2) ORDER BY i.created_at DESC LIMIT 200`,
          [u.school_id, u.id],
        )
      : await q(
          `SELECT ${cols} FROM items i LEFT JOIN users us ON us.id = i.user_id
           WHERE i.user_id = $1 ORDER BY i.created_at DESC LIMIT 200`,
          [u.id],
        );
  return { items };
});
