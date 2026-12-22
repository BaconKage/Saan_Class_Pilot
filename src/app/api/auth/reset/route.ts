import { createHash } from "node:crypto";
import { q1 } from "@/lib/db";
import { setPassword, startSession } from "@/lib/auth";
import { body, HttpError, route, str } from "@/lib/http";

/** Set a new password from an emailed link. Each link works once. */
export const POST = route(async (req: Request) => {
  const b = await body(req);
  const token = str(b.token, "Reset link", 200);
  const password = str(b.password, "New password", 200);
  if (password.length < 8) throw new HttpError(400, "New password must be at least 8 characters.");
  const row = await q1<{ user_id: number }>(
    `UPDATE password_resets SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING user_id`,
    [createHash("sha256").update(token).digest("hex")],
  );
  if (!row) throw new HttpError(400, "This link has expired or was already used. Ask for a new one.");
  await setPassword(row.user_id, password);
  await startSession(row.user_id);
  return { ok: true };
});
