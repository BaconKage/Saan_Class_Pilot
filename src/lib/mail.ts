import "server-only";

/** Email through Resend (https://resend.com). Set RESEND_API_KEY and MAIL_FROM in Vercel to switch it on.
 *  RESEND_API_URL is only for the smoke test, which catches the email instead of sending it. */
export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendMail(m: { to: string; subject: string; text: string; html: string }) {
  const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Email was not sent (${res.status}): ${(await res.text()).slice(0, 300)}`);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function resetEmail(o: { name: string; app: string; color: string; link: string; minutes: number }) {
  const text = `Hello ${o.name},\n\nUse this link to set a new password for ${o.app}. It works once, for ${o.minutes} minutes:\n\n${o.link}\n\nIf you did not ask for this, ignore this email. Your password stays the same.\n`;
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:16px;line-height:1.55;color:#17181c;max-width:520px;margin:0 auto;padding:28px 20px">
<p style="font-weight:700;font-size:18px;margin:0 0 18px">${esc(o.app)}</p>
<p>Hello ${esc(o.name)},</p>
<p>Use this button to set a new password. It works once, for ${o.minutes} minutes.</p>
<p style="margin:26px 0"><a href="${esc(o.link)}" style="background:${esc(o.color)};color:#fff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:600;display:inline-block">Set a new password</a></p>
<p style="color:#6b6f76;font-size:14px">If the button does not work, copy this link:<br><span style="word-break:break-all">${esc(o.link)}</span></p>
<p style="color:#6b6f76;font-size:14px">If you did not ask for this, ignore this email. Your password stays the same.</p></div>`;
  return { text, html };
}
