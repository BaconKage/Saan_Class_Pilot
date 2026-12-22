"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, AuthFrame, useHostBrand } from "@/components/client";
import { Icon } from "@/components/icons";

export default function Forgot() {
  const brand = useHostBrand();
  const [email, setEmail] = useState("");
  const [on, setOn] = useState<boolean | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/auth/forgot").then((r) => setOn(r.configured)).catch(() => setOn(false)); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/auth/forgot", { body: { email } });
      setSent(true);
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <AuthFrame brand={brand}>
      {sent ? (
        <div className="stack">
          <h1 className="display">Check your email</h1>
          <p className="lede">If <b>{email}</b> has an account, a link to set a new password is on its way. It works once, for 45 minutes.</p>
          <p className="small muted">Nothing after a few minutes? Look in the spam folder, or ask your principal to reset it for you.</p>
          <Link href="/login" className="btn secondary">Back to sign in</Link>
        </div>
      ) : on === false ? (
        <div className="stack">
          <h1 className="display">Forgot your password?</h1>
          <p className="lede">Ask your principal to reset it. They open <b>My school</b>, find your name and press <b>Reset password</b>. You get a temporary password right away.</p>
          <p className="muted">Principals: ask {brand?.partner_name ?? "SAAN"} to reset yours.</p>
          <Link href="/login" className="btn secondary">Back to sign in</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <div>
            <h1 className="display">Forgot your password?</h1>
            <p className="muted lede">Enter your email and we will send you a link to set a new one.</p>
          </div>
          {err && <div className="alert">{err}</div>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="full big" disabled={busy || on === null}>{busy ? <span className="spinner" /> : <>Send the link<Icon name="arrow-right" size={18} className="nudge" /></>}</button>
          <p className="small muted"><Link href="/login">Back to sign in</Link></p>
        </form>
      )}
    </AuthFrame>
  );
}
