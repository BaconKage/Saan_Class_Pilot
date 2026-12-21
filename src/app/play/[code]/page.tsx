"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, LETTERS } from "@/components/client";
import { Rich } from "@/components/rich";

export default function PlayRoom() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState<number | null>(null);

  useEffect(() => {
    const t = localStorage.getItem(`cp_play_${code}`);
    if (!t) router.replace(`/play?code=${code}`);
    else setToken(t);
  }, [code, router]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    async function tick() {
      try {
        const d = await api(`/api/play/${code}?token=${encodeURIComponent(token!)}`);
        if (alive) { setS(d); setErr(""); }
      } catch (e: any) {
        if (!alive) return;
        if (e.status === 401) router.replace(`/play?code=${code}`);
        else setErr(e.message);
      }
    }
    tick();
    const t = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(t); };
  }, [token, code, router]);

  async function answer(choice: number) {
    if (!s || s.my_choice !== null || sending !== null) return;
    setSending(choice);
    try {
      await api(`/api/play/${code}`, { body: { token, q_index: s.q_index, choice } });
      setS({ ...s, my_choice: choice });
    } catch (e: any) {
      setErr(e.message);
    }
    setSending(null);
  }

  if (!s) return <div className="phone">{err ? <div className="alert">{err}</div> : <div className="spinner dark" />}</div>;

  const reveal = s.answer_index !== null;
  return (
    <div className="phone stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <b>{s.nickname}</b>
        <span className="pill">Score {s.score}</span>
      </div>
      {err && <div className="alert">{err}</div>}

      {s.state === "lobby" && (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>You&apos;re in! 🎉</h2>
          <p className="muted">Look at the board. The quiz starts when your teacher is ready.</p>
          <div className="spinner dark" style={{ margin: "10px auto" }} />
        </div>
      )}

      {(s.state === "question" || s.state === "reveal") && s.question && (
        <div className="card stack">
          <div className="muted small">Question {s.q_index + 1} of {s.total}</div>
          <h2><Rich text={s.question.question} /></h2>
          <div className="stack">
            {s.question.options.map((o: string, k: number) => {
              const cls = reveal
                ? k === s.answer_index ? "right" : k === s.my_choice ? "wrong" : ""
                : k === s.my_choice ? "chosen" : "";
              return (
                <button key={k} className={`opt ${cls}`} disabled={s.my_choice !== null || reveal} onClick={() => answer(k)}
                  style={{ opacity: !reveal && s.my_choice !== null && k !== s.my_choice ? 0.5 : 1 }}>
                  <span className="letter" style={{ background: ["var(--opt-a)", "var(--opt-b)", "var(--opt-c)", "var(--opt-d)"][k] }}>{LETTERS[k]}</span>
                  <Rich text={o} />
                </button>
              );
            })}
          </div>
          {!reveal && s.my_choice !== null && <div className="alert info">Answer sent. Wait for your teacher to show the answer.</div>}
          {!reveal && s.my_choice === null && <div className="muted small">Tap your answer. You get one try.</div>}
          {reveal && (
            <div className={s.my_choice === s.answer_index ? "alert good" : "alert"}>
              <b>{s.my_choice === null ? "No answer this time." : s.my_choice === s.answer_index ? "Correct! ✓" : "Not quite."}</b>
              <div>{s.explanation}</div>
            </div>
          )}
        </div>
      )}

      {s.state === "ended" && (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>Quiz finished</h2>
          <p style={{ fontSize: "1.4rem" }}>Your score: <b>{s.score} / {s.total}</b></p>
          {s.leaderboard?.length > 0 && (
            <div className="stack">
              {s.leaderboard.map((p: any, k: number) => (
                <div key={p.nickname}>{["🥇", "🥈", "🥉"][k] ?? `${k + 1}.`} {p.nickname} · {p.score}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
