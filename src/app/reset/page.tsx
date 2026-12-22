"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, AuthFrame, useHostBrand } from "@/components/client";

export default function Reset() {
  const brand = useHostBrand();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setToken((t) => t || window.location.hash.slice(1)); // keep it if this runs twice
    // Take the token out of the address bar and history.
    window.history.replaceState(null, "", "/reset");
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/auth/reset", { body: { token, password } });
      router.replace("/app");
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <AuthFrame brand={brand}>
      {token === "" ? (
        <div className="stack">
          <h1 className="display">This link is not complete</h1>
          <p className="lede">Open the link from the email again, or ask for a new one.</p>
          <Link href="/forgot" className="btn">Ask for a new link</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <div>
            <h1 className="display">Set a new password</h1>
            <p className="muted lede">You will be signed out on your other devices.</p>
          </div>
          {err && <div className="alert">{err} <Link href="/forgot">Ask for a new link</Link></div>}
          <div className="field">
            <label htmlFor="pw">New password (8+ characters)</label>
            <input id="pw" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
          </div>
          <button className="full big" disabled={busy || !token}>{busy ? <span className="spinner" /> : "Save and sign in"}</button>
        </form>
      )}
    </AuthFrame>
  );
}
