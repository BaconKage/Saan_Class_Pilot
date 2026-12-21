"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, BrandMark, useHostBrand } from "@/components/client";

export default function Join() {
  const brand = useHostBrand();
  const router = useRouter();
  const [f, setF] = useState({ code: "", name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (code) setF((x) => ({ ...x, code: code.toUpperCase() }));
  }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/auth/join", { body: f });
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
          <h1>Join your school</h1>
          <p className="muted">Create your teacher account with the school code your principal or SAAN gave you.</p>
          {err && <div className="alert">{err}</div>}
          <div className="field">
            <label htmlFor="code">School code</label>
            <input id="code" placeholder="e.g. DPS-7K3Q" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} required />
          </div>
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input id="name" value={f.name} onChange={set("name")} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" value={f.email} onChange={set("email")} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Choose a password (8+ characters)</label>
            <input id="pw" type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={set("password")} required />
          </div>
          <button className="full big" disabled={busy}>{busy ? "Creating your account…" : "Create account"}</button>
          <p className="small muted">Already have an account? <Link href="/login">Sign in</Link>.</p>
        </form>
      </div>
    </>
  );
}
