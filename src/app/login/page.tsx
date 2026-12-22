"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, AuthFrame, useHostBrand } from "@/components/client";
import { Icon } from "@/components/icons";
import { SlideShowcase } from "@/components/showcase";

export default function Login() {
  const brand = useHostBrand();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/auth/login", { body: { email, password } });
      router.replace("/app");
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <AuthFrame brand={brand} aside={<AsideCopy />}>
        <form className="stack" onSubmit={submit}>
          <div>
            <h1 className="display">Welcome back</h1>
            <p className="muted lede">Sign in to prepare today&apos;s lessons.</p>
          </div>
          {err && <div className="alert">{err}</div>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <div className="label-row"><label htmlFor="pw">Password</label><Link href="/forgot" className="small">Forgot password?</Link></div>
            <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="full big" disabled={busy}>{busy ? <><span className="spinner" />Signing in…</> : <>Sign in<Icon name="arrow-right" size={18} className="nudge" /></>}</button>
          <p className="small muted">
            New teacher? <Link href="/join">Join your school with a school code</Link>.
          </p>
        </form>
    </AuthFrame>
  );
}

function AsideCopy() {
  return (
    <div className="aside-inner">
      <SlideShowcase compact />
      <p className="aside-quote">Slides, a live quiz and a note for parents, from one chapter name.</p>
    </div>
  );
}
