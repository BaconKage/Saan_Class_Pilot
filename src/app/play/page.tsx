"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, BrandMark, useHostBrand } from "@/components/client";
import { Icon } from "@/components/icons";

export default function PlayJoin() {
  const brand = useHostBrand();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("code");
    if (c) setCode(c.replace(/\D/g, "").slice(0, 6));
    setNickname(localStorage.getItem("cp_nick") || "");
  }, []);
  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ token: string; code: string }>("/api/play/join", { body: { code, nickname } });
      localStorage.setItem(`cp_play_${r.code}`, r.token);
      localStorage.setItem("cp_nick", nickname);
      router.push(`/play/${r.code}`);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <>
      <header className="topbar plain"><BrandMark brand={brand} /></header>
      <div className="phone">
        <form className="card stack enter" onSubmit={join}>
          <div className="play-badge"><Icon name="qr" size={22} /></div>
          <h1 style={{ margin: 0 }}>Join the quiz</h1>
          {err && <div className="alert">{err}</div>}
          <div className="field">
            <label htmlFor="code">Code on the board</label>
            <input id="code" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="6 digits" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required
              className="code-input" />
          </div>
          <div className="field">
            <label htmlFor="nick">Nickname</label>
            <input id="nick" maxLength={20} autoComplete="off" placeholder="e.g. Rocket Riya" value={nickname}
              onChange={(e) => setNickname(e.target.value)} required className="input-lg" />
          </div>
          <p className="small muted">Use a nickname only. Don&apos;t type your full name or phone number.</p>
          <button className="big full" disabled={busy || code.length !== 6}>{busy ? <><span className="spinner" />Joining…</> : <>Join<Icon name="arrow-right" size={18} className="nudge" /></>}</button>
        </form>
      </div>
    </>
  );
}
