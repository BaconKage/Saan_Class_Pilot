"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, BrandMark, useHostBrand } from "@/components/client";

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
    <>
      <header className="topbar"><BrandMark brand={brand} /></header>
      <div className="narrow">
        <form className="card stack" onSubmit={submit}>
          <h1>Sign in</h1>
          {err && <div className="alert">{err}</div>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="full big" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <p className="small muted">
            New teacher? <Link href="/join">Join your school with a school code</Link>.<br />
            Forgot your password? Ask your principal or SAAN to reset it.
          </p>
        </form>
      </div>
    </>
  );
}
