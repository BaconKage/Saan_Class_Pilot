"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { api, LETTERS, Loading, Shell, useMe } from "@/components/client";
import { Rich } from "@/components/rich";
import { Icon, Medal } from "@/components/icons";
import { ask, toast } from "@/components/ui";

export default function LiveBoard() {
  const { me } = useMe();
  const { code } = useParams<{ code: string }>();
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState("");
  const [qr, setQr] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const taps = useRef(0); // a poll that began before the latest tap is out of date

  useEffect(() => {
    const url = `${window.location.origin}/play?code=${code}`;
    setJoinUrl(url);
    QRCode.toDataURL(url, { width: 320, margin: 1 }).then(setQr).catch(() => {});
  }, [code]);

  useEffect(() => {
    if (!me?.user) return;
    let alive = true;
    async function tick() {
      const from = taps.current;
      try {
        const d = await api(`/api/live/${code}`);
        if (alive && from === taps.current) { setS(d); setErr(""); }
      } catch (e: any) {
        if (alive) setErr(e.message);
      }
    }
    tick();
    const t = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(t); };
  }, [me?.user, code]);

  async function act(action: string, extra: object = {}) {
    setBusy(true);
    taps.current++;
    try {
      const d = await api(`/api/live/${code}`, { body: { action, ...extra } });
      taps.current++;
      setS(d);
    } catch (e: any) {
      toast(e.message, "bad");
    }
    setBusy(false);
  }

  if (!me?.user) return <Loading />;
  if (err && !s) return <Shell me={me}><div className="page"><div className="alert">{err}</div></div></Shell>;
  if (!s) return <Shell me={me}><Loading /></Shell>;

  const host = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
  const max = Math.max(1, ...s.counts);
  const reveal = s.state === "reveal";

  return (
    <Shell me={me}>
      <div className="page">
        <div className="row noprint" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <div><p className="eyebrow"><span className="live-dot" />Live quiz</p><h2 style={{ margin: 0 }}>{s.title}</h2></div>
          <div className="row">
            <span className="muted row" style={{ gap: 6 }}><Icon name="users" size={17} />{s.players.length} joined · code <b className="mono">{s.code}</b></span>
            <button className="secondary" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())}>
              <Icon name="expand" size={17} />Full screen
            </button>
          </div>
        </div>

        <div ref={box} className="card live-box">
          {s.state === "lobby" && (
            <div className="grid2" style={{ gridTemplateColumns: "auto 1fr", alignItems: "center", gap: 40, flex: 1 }}>
              {qr && <div className="qr-frame"><img src={qr} alt="QR code to join" /></div>}
              <div className="stack">
                <div style={{ fontSize: "clamp(1.1rem,2vw,1.8rem)" }}>Scan the QR code, or go to <b>{host}</b> and enter</div>
                <div className="bigcode">{s.code}</div>
                <div className="muted">Students type only a nickname. No account or personal details.</div>
                <div className="chips">
                  {s.players.length === 0 ? <span>Waiting for students…</span> : s.players.map((p: string) => <span key={p} className="pop">{p}</span>)}
                </div>
                <label className="row section-pick">
                  <span className="muted">Class {s.grade}, section</span>
                  <select value={s.section ?? ""} onChange={(e) => act("section", { section: e.target.value })}>
                    <option value="">Not set</option>
                    {[..."ABCDEFGH"].map((x) => <option key={x}>{x}</option>)}
                  </select>
                </label>
                <div><button className="big" disabled={busy || s.total === 0} onClick={() => act("next")}>Start first question<Icon name="arrow-right" size={19} className="nudge" /></button></div>
              </div>
            </div>
          )}

          {(s.state === "question" || reveal) && s.question && (
            <div className="qboard" style={{ flex: 1 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="muted">Question {s.current_q + 1} of {s.total}</span>
                <span className="muted"><b style={{ fontSize: "1.4rem", color: "var(--ink)" }}>{s.answered}</b> / {s.players.length} answered · code {s.code}</span>
              </div>
              <h2 style={{ marginTop: 10 }}><Rich text={s.question.question} /></h2>
              <div className="options">
                {s.question.options.map((o: string, k: number) => (
                  <div key={k} className={`opt ${reveal && k === s.question.answer_index ? "right" : ""}`} style={{ flexDirection: "column", alignItems: "stretch" }}>
                    <div className="row" style={{ flexWrap: "nowrap", gap: 14 }}>
                      <span className="letter">{LETTERS[k]}</span>
                      <span style={{ flex: 1 }}><Rich text={o} /></span>
                      {reveal && <span className="count">{s.counts[k]}</span>}
                    </div>
                    {reveal && <div className="bar"><i style={{ width: `${(100 * s.counts[k]) / max}%` }} /></div>}
                  </div>
                ))}
              </div>
              {reveal && <div className="alert good" style={{ marginTop: 16, fontSize: "1.15rem" }}><Rich text={s.question.explanation} /></div>}
              {reveal && s.leaderboard.length > 0 && (
                <div className="chips" style={{ marginTop: 14 }}>
                  {s.leaderboard.slice(0, 5).map((p: any, k: number) => <span key={p.nickname}>{k + 1}. {p.nickname} · {p.score}</span>)}
                </div>
              )}
              <div className="row noprint" style={{ justifyContent: "flex-end", marginTop: 18 }}>
                {!reveal && <button className="big" disabled={busy} onClick={() => act("reveal")}>Show answer</button>}
                {reveal && (
                  <button className="big" disabled={busy} onClick={() => act("next")}>
                    {s.current_q + 1 < s.total ? <>Next question<Icon name="arrow-right" size={19} className="nudge" /></> : <><Icon name="trophy" size={19} />Finish and show winners</>}
                  </button>
                )}
              </div>
            </div>
          )}

          {s.state === "ended" && (
            <div className="stack" style={{ textAlign: "center", margin: "auto" }}>
              <div className="trophy-mark"><Icon name="trophy" size={34} /></div>
              <h1>Top scores</h1>
              {s.leaderboard.length === 0 && <p className="muted">No answers were recorded.</p>}
              {s.leaderboard.map((p: any, k: number) => (
                <div key={p.nickname} className={`podium-row ${k < 3 ? "top" : ""}`} style={{ animationDelay: `${k * 90}ms` }}>
                  {k < 3 ? <Medal place={k + 1} size={44} /> : <span className="podium-n">{k + 1}</span>}
                  <span className="podium-name">{p.nickname}</span>
                  <span className="muted podium-score">{p.score}/{s.total}</span>
                </div>
              ))}
              <p className="small muted">Student nicknames and answers are deleted automatically within 24 hours.</p>
              <div className="row" style={{ justifyContent: "center" }}>
                {s.leaderboard.length > 0 && <Link className="btn" href="/app/progress"><Icon name="progress" size={17} />See what the class found hard</Link>}
                <Link className="btn secondary" href="/app/library">Back to library</Link>
              </div>
            </div>
          )}
        </div>
        {s.state !== "ended" && (
          <div className="noprint" style={{ textAlign: "right", marginTop: 10 }}>
            <button className="ghost" onClick={async () => (await ask({ title: "End this quiz now?", body: "Students' phones will show that it has ended. Answers so far are counted.", action: "End quiz" })) && act("end")}><Icon name="x" size={16} />End quiz</button>
          </div>
        )}
      </div>
    </Shell>
  );
}
