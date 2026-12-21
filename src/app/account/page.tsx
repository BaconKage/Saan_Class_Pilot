"use client";
import { useState } from "react";
import { api, initials, Loading, Shell, useMe } from "@/components/client";

export default function Account() {
  const { me } = useMe();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!me?.user) return <Loading />;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/auth/password", { body: { current: cur, next } });
      setMsg({ ok: true, text: "Password changed." });
      setCur("");
      setNext("");
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
  }
  return (
    <Shell me={me}>
      <div className="narrow">
        <div className="card account-card">
          <span className="avatar xl">{initials(me.user.name)}</span>
          <div>
            <h1 style={{ margin: "0 0 2px" }}>{me.user.name}</h1>
            <div className="muted">{me.user.email}</div>
            {me.school && <div className="muted small">{me.school.name}</div>}
          </div>
        </div>
        <form className="card stack" onSubmit={save}>
          <h2>Change password</h2>
          {msg && <div className={msg.ok ? "alert good" : "alert"}>{msg.text}</div>}
          <div className="field">
            <label>Current password</label>
            <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required />
          </div>
          <div className="field">
            <label>New password (8+ characters)</label>
            <input type="password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
          </div>
          <button>Save new password</button>
        </form>
      </div>
    </Shell>
  );
}
