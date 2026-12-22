import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { q, q1 } from "@/lib/db";
import { body, route, str } from "@/lib/http";
import { mailConfigured, resetEmail, sendMail } from "@/lib/mail";
import { brandForUser } from "@/lib/school";

const MINUTES = 45;

/** Is reset by email switched on? The page explains what to do when it is not. */
export const GET = route(async () => ({ configured: mailConfigured() }));

/**
 * The link's address comes from settings or a registered partner domain, never from the request's own Host header:
 * otherwise someone could make us email a link that sends the token to their site.
 */
async function siteUrl(req: Request) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host && (await q1(`SELECT id FROM partners WHERE lower(domain) = $1`, [host]))) return `https://${host}`;
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const email = str(b.email, "Email").toLowerCase();
  const reply = { ok: true, configured: mailConfigured() };
  if (!reply.configured) return reply;
  const base = await siteUrl(req);

  // Look the account up after answering, so the reply (and how long it takes) never tells whether an email has an account.
  after(async () => {
    try {
      const u = await q1<any>(`SELECT id, role, name, email, school_id, partner_id FROM users WHERE email = $1`, [email]);
      if (!u) return;
      const recent = await q1<{ n: number }>(
        `SELECT count(*)::int AS n FROM password_resets WHERE user_id = $1 AND created_at > now() - interval '1 hour'`,
        [u.id],
      );
      if ((recent?.n ?? 0) >= 3) return;
      const token = randomBytes(32).toString("base64url");
      await q(
        `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '${MINUTES} minutes')`,
        [u.id, createHash("sha256").update(token).digest("hex")],
      );
      const brand = await brandForUser(u);
      // After the #, so the token is not sent to the server or written to its logs when the page opens.
      const mail = resetEmail({ name: u.name, app: brand.app_name, color: brand.brand_color, link: `${base}/reset#${token}`, minutes: MINUTES });
      await sendMail({ to: u.email, subject: `Set a new password for ${brand.app_name}`, ...mail });
    } catch (e) {
      console.error("password reset email failed:", e instanceof Error ? e.message : e);
    }
  });
  return reply;
});
