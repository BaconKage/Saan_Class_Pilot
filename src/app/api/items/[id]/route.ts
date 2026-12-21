import { q, q1 } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { body, HttpError, route } from "@/lib/http";
import { canEdit, canSee } from "@/lib/access";

type Ctx = { params: Promise<{ id: string }> };

async function load(ctx: Ctx) {
  const { id } = await ctx.params;
  const item = await q1<any>(
    `SELECT i.*, us.name AS author FROM items i LEFT JOIN users us ON us.id = i.user_id WHERE i.id = $1`,
    [Number(id)],
  );
  if (!item) throw new HttpError(404, "Not found.");
  return item;
}

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const u = await requireUser();
  const item = await load(ctx);
  if (!canSee(u, item)) throw new HttpError(404, "Not found.");
  return { item: { ...item, can_edit: canEdit(u, item) } };
});

/** Share with school, rename, or save teacher edits to the content. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const u = await requireUser();
  const item = await load(ctx);
  if (!canEdit(u, item)) throw new HttpError(403, "Only the author can change this.");
  const b = await body(req);
  if (typeof b.shared === "boolean") await q(`UPDATE items SET shared = $1 WHERE id = $2`, [b.shared, item.id]);
  if (typeof b.title === "string" && b.title.trim()) {
    await q(`UPDATE items SET title = $1 WHERE id = $2`, [b.title.trim().slice(0, 200), item.id]);
  }
  if (b.content && typeof b.content === "object") {
    const json = JSON.stringify(b.content);
    if (json.length > 200_000) throw new HttpError(400, "Content is too large.");
    await q(`UPDATE items SET content = $1 WHERE id = $2`, [json, item.id]);
  }
  return { ok: true };
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const u = await requireUser();
  const item = await load(ctx);
  if (!canEdit(u, item)) throw new HttpError(403, "Only the author can delete this.");
  await q(`DELETE FROM items WHERE id = $1`, [item.id]);
  return { ok: true };
});
