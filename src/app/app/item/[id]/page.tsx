"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, fmtDate, LETTERS, Loading, Shell, useMe } from "@/components/client";

export default function ItemPage() {
  const { me } = useMe();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<any>(null);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api(`/api/items/${id}`).then((d) => setItem(d.item)).catch((e) => setErr(e.message));
  }, [id]);
  useEffect(() => {
    if (me?.user) load();
  }, [me?.user, load]);

  if (!me?.user) return <Loading />;
  if (err) return <Shell me={me}><div className="page"><div className="alert">{err}</div></div></Shell>;
  if (!item) return <Shell me={me}><Loading /></Shell>;

  async function makeFrom(kind: "quiz" | "recap") {
    setBusy(kind);
    try {
      const r = await api<{ id: number }>("/api/generate", { body: { kind, from_item_id: item.id, language: item.language } });
      router.push(`/app/item/${r.id}`);
    } catch (e: any) {
      alert(e.message);
      setBusy(null);
    }
  }
  async function startLive() {
    setBusy("live");
    try {
      const r = await api<{ code: string }>("/api/live", { body: { item_id: item.id } });
      router.push(`/app/live/${r.code}`);
    } catch (e: any) {
      alert(e.message);
      setBusy(null);
    }
  }
  async function toggleShare() {
    await api(`/api/items/${item.id}`, { method: "PATCH", body: { shared: !item.shared } });
    setItem({ ...item, shared: !item.shared });
  }
  async function remove() {
    if (!confirm("Delete this from your library? This can't be undone.")) return;
    await api(`/api/items/${item.id}`, { method: "DELETE" });
    router.replace("/app/library");
  }
  async function saveEdits(content: any) {
    await api(`/api/items/${item.id}`, { method: "PATCH", body: { content, title: content.title } });
    setEditing(false);
    load();
  }

  return (
    <Shell me={me}>
      <div className="page">
        <div className="row noprint" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <div className="row">
              <span className={`pill ${item.kind}`}>{item.kind}</span>
              {item.test_mode && <span className="pill test">test mode content</span>}
            </div>
            <h1 style={{ margin: "6px 0 2px" }}>{item.title}</h1>
            <div className="muted small">
              {item.board} · Class {item.grade} · {item.subject} · {item.language} · {fmtDate(item.created_at)}
              {item.author ? ` · ${item.author}` : ""}
            </div>
          </div>
          <div className="row">
            {item.kind === "lesson" && !editing && (
              <>
                <button className="secondary" disabled={!!busy} onClick={() => makeFrom("quiz")}>
                  {busy === "quiz" ? <><span className="spinner dark" /> Making quiz…</> : "Make quiz"}
                </button>
                <button className="secondary" disabled={!!busy} onClick={() => makeFrom("recap")}>
                  {busy === "recap" ? <><span className="spinner dark" /> Making recap…</> : "Make recap"}
                </button>
              </>
            )}
            {item.kind === "quiz" && !editing && (
              <button disabled={!!busy} onClick={startLive}>
                {busy === "live" ? "Starting…" : "▶ Start live quiz (phones)"}
              </button>
            )}
            {item.can_edit && !editing && <button className="secondary" onClick={() => setEditing(true)}>Edit</button>}
            <button className="secondary" onClick={() => window.print()}>Print</button>
          </div>
        </div>
        {item.can_edit && item.school_id && !editing && (
          <label className="row small noprint" style={{ fontWeight: 500, marginBottom: 12, cursor: "pointer" }}>
            <input type="checkbox" checked={item.shared} onChange={toggleShare} style={{ width: "auto" }} />
            Share with my school (colleagues can use it from their library)
          </label>
        )}

        {editing ? (
          <Editor item={item} onCancel={() => setEditing(false)} onSave={saveEdits} />
        ) : item.kind === "lesson" ? (
          <LessonView c={item.content} />
        ) : item.kind === "quiz" ? (
          <QuizPractice c={item.content} />
        ) : (
          <RecapView c={item.content} />
        )}

        {item.can_edit && !editing && (
          <div className="noprint" style={{ marginTop: 30, textAlign: "right" }}>
            <button className="danger" onClick={remove}>Delete</button>
          </div>
        )}
      </div>
    </Shell>
  );
}

/* ---------------- Lesson presenter ---------------- */
function LessonView({ c }: { c: any }) {
  const slides: any[] = [
    { kind: "title" },
    ...(c.slides ?? []).map((s: any) => ({ kind: "slide", ...s })),
    ...(c.key_terms?.length ? [{ kind: "terms" }] : []),
  ];
  const [i, setI] = useState(0);
  const [fs, setFs] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))), [slides.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); go(1); }
      if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(-1); }
      if (e.key === "f" || e.key === "F") toggleFs();
      if (e.key === "Escape") setFs(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const onChange = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(() => setFs((x) => !x));
    else setFs((x) => !x);
  }

  const s = slides[i];
  return (
    <>
      <div ref={box} className={`presenter ${fs ? "fs" : ""}`}>
        <div className="slide">
          {s.kind === "title" && (
            <>
              <div className="kicker">Today&apos;s lesson</div>
              <h2>{c.title}</h2>
              <p style={{ fontSize: "clamp(1.1rem, 2vw, 2rem)" }}>{c.summary}</p>
              {c.learning_objectives?.length > 0 && (
                <>
                  <div className="kicker" style={{ marginTop: "3vh" }}>By the end of class you can</div>
                  <ul>{c.learning_objectives.map((o: string, k: number) => <li key={k}>{o}</li>)}</ul>
                </>
              )}
            </>
          )}
          {s.kind === "slide" && (
            <>
              <div className="kicker">Slide {i} of {(c.slides ?? []).length}</div>
              <h2>{s.heading}</h2>
              <ul>{(s.points ?? []).map((p: string, k: number) => <li key={k}>{p}</li>)}</ul>
              <div className="extras">
                {s.ask_the_class && <div className="extra ask"><b>Ask the class</b>{s.ask_the_class}</div>}
                {s.board_activity && <div className="extra"><b>Board activity</b>{s.board_activity}</div>}
                {s.visual_idea && <div className="extra"><b>Draw / show</b>{s.visual_idea}</div>}
              </div>
            </>
          )}
          {s.kind === "terms" && (
            <>
              <div className="kicker">Key words</div>
              <h2>Words to remember</h2>
              <ul>{c.key_terms.map((t: any, k: number) => <li key={k}><b>{t.term}</b>: {t.meaning}</li>)}</ul>
            </>
          )}
        </div>
        <div className="pbar">
          <button className="secondary" onClick={() => go(-1)} disabled={i === 0}>◀ Back</button>
          <div className="dots">{slides.map((_, k) => <span key={k} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}</div>
          <button className="secondary" onClick={toggleFs}>{fs ? "Exit full screen" : "⛶ Full screen"}</button>
          <button onClick={() => go(1)} disabled={i === slides.length - 1}>Next ▶</button>
        </div>
      </div>
      {c.teacher_tips?.length > 0 && (
        <div className="card noprint" style={{ marginTop: 18 }}>
          <h3>Teacher tips (not shown to the class)</h3>
          <ul>{c.teacher_tips.map((t: string, k: number) => <li key={k}>{t}</li>)}</ul>
          <p className="small muted">Keys: → or Page Down for next, ← for back, F for full screen. Most panel remotes and clickers work too.</p>
        </div>
      )}
    </>
  );
}

/* ---------------- Quiz on the board (no phones) ---------------- */
function QuizPractice({ c }: { c: any }) {
  const qs: any[] = c.questions ?? [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const qq = qs[i];
  if (!qq) return <div className="card">This quiz has no questions.</div>;
  function pick(k: number) {
    if (picked !== null) return;
    setPicked(k);
    if (k === qq.answer_index) setScore((s) => s + 1);
  }
  return (
    <div className="card qboard">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="muted">Question {i + 1} of {qs.length} · Class score {score}</span>
        <span className="small muted noprint">Practice on the board. For phones, use “Start live quiz”.</span>
      </div>
      <h2 style={{ marginTop: 10 }}>{qq.question}</h2>
      <div className="options">
        {qq.options.map((o: string, k: number) => (
          <button
            key={k}
            className={`opt ${picked !== null && k === qq.answer_index ? "right" : ""} ${picked === k && k !== qq.answer_index ? "wrong" : ""}`}
            onClick={() => pick(k)}
          >
            <span className="letter">{LETTERS[k]}</span>{o}
          </button>
        ))}
      </div>
      {picked !== null && <div className="alert good" style={{ marginTop: 16, fontSize: "1.1rem" }}>{qq.explanation}</div>}
      <div className="row noprint" style={{ marginTop: 18, justifyContent: "flex-end" }}>
        {picked !== null && i < qs.length - 1 && (
          <button className="big" onClick={() => { setI(i + 1); setPicked(null); }}>Next question ▶</button>
        )}
        {picked !== null && i === qs.length - 1 && (
          <button className="big secondary" onClick={() => { setI(0); setPicked(null); setScore(0); }}>Restart</button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Recap ---------------- */
function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

function RecapView({ c }: { c: any }) {
  const notesText =
    `${c.title}\n\n${c.summary}\n\nNotes:\n${(c.notes ?? []).map((n: string, k: number) => `${k + 1}. ${n}`).join("\n")}` +
    `\n\nKey words:\n${(c.key_terms ?? []).map((t: any) => `- ${t.term}: ${t.meaning}`).join("\n")}` +
    `\n\nHomework:\n${(c.homework ?? []).map((h: string, k: number) => `${k + 1}. ${h}`).join("\n")}`;
  return (
    <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
      <div className="card stack">
        <p style={{ fontSize: "1.1rem" }}>{c.summary}</p>
        <h3>Notes</h3>
        <ol>{(c.notes ?? []).map((n: string, k: number) => <li key={k}>{n}</li>)}</ol>
        <h3>Key words</h3>
        <ul>{(c.key_terms ?? []).map((t: any, k: number) => <li key={k}><b>{t.term}</b>: {t.meaning}</li>)}</ul>
        <h3>Homework</h3>
        <ol>{(c.homework ?? []).map((h: string, k: number) => <li key={k}>{h}</li>)}</ol>
        <div className="noprint"><CopyButton text={notesText} label="Copy notes and homework" /></div>
      </div>
      <div className="card stack">
        <h3>Message for parents</h3>
        <p style={{ whiteSpace: "pre-wrap", background: "#e7f6ec", padding: 16, borderRadius: 12 }}>{c.parent_message}</p>
        <div className="row noprint">
          <CopyButton text={c.parent_message} label="Copy for WhatsApp" />
          <a className="btn secondary" href={`https://wa.me/?text=${encodeURIComponent(c.parent_message)}`} target="_blank" rel="noreferrer">
            Open in WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Editor ---------------- */
const lines = (a: string[] | undefined) => (a ?? []).join("\n");
const unlines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Editor({ item, onCancel, onSave }: { item: any; onCancel: () => void; onSave: (c: any) => Promise<void> }) {
  const [c, setC] = useState<any>(() => structuredClone(item.content));
  const [saving, setSaving] = useState(false);
  const upd = (fn: (x: any) => void) => setC((prev: any) => { const n = structuredClone(prev); fn(n); return n; });

  return (
    <div className="card stack">
      <div className="field">
        <label>Title</label>
        <input value={c.title} onChange={(e) => upd((n) => (n.title = e.target.value))} />
      </div>

      {item.kind === "lesson" && (
        <>
          <div className="field">
            <label>Summary</label>
            <textarea value={c.summary} onChange={(e) => upd((n) => (n.summary = e.target.value))} />
          </div>
          {(c.slides ?? []).map((s: any, k: number) => (
            <div key={k} className="edit-slide stack">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <b>Slide {k + 1}</b>
                <div className="row">
                  <button type="button" className="ghost" disabled={k === 0} onClick={() => upd((n) => { const [x] = n.slides.splice(k, 1); n.slides.splice(k - 1, 0, x); })}>↑</button>
                  <button type="button" className="ghost" disabled={k === c.slides.length - 1} onClick={() => upd((n) => { const [x] = n.slides.splice(k, 1); n.slides.splice(k + 1, 0, x); })}>↓</button>
                  <button type="button" className="ghost" onClick={() => upd((n) => n.slides.splice(k, 1))}>Remove</button>
                </div>
              </div>
              <input value={s.heading} onChange={(e) => upd((n) => (n.slides[k].heading = e.target.value))} />
              <label>Points (one per line)</label>
              <textarea value={lines(s.points)} onChange={(e) => upd((n) => (n.slides[k].points = e.target.value.split("\n")))} />
              <div className="fields2">
                <div className="field"><label>Ask the class</label><textarea value={s.ask_the_class} onChange={(e) => upd((n) => (n.slides[k].ask_the_class = e.target.value))} /></div>
                <div className="field"><label>Board activity</label><textarea value={s.board_activity} onChange={(e) => upd((n) => (n.slides[k].board_activity = e.target.value))} /></div>
              </div>
            </div>
          ))}
          <button type="button" className="secondary" onClick={() => upd((n) => n.slides.push({ heading: "New slide", points: [""], visual_idea: "", board_activity: "", ask_the_class: "" }))}>
            + Add slide
          </button>
        </>
      )}

      {item.kind === "quiz" &&
        (c.questions ?? []).map((qq: any, k: number) => (
          <div key={k} className="edit-slide stack">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Question {k + 1}</b>
              <button type="button" className="ghost" onClick={() => upd((n) => n.questions.splice(k, 1))}>Remove</button>
            </div>
            <input value={qq.question} onChange={(e) => upd((n) => (n.questions[k].question = e.target.value))} />
            {qq.options.map((o: string, j: number) => (
              <div key={j} className="row">
                <input type="radio" name={`ans${k}`} checked={qq.answer_index === j} onChange={() => upd((n) => (n.questions[k].answer_index = j))} style={{ width: "auto" }} title="Correct answer" />
                <b>{LETTERS[j]}</b>
                <input value={o} onChange={(e) => upd((n) => (n.questions[k].options[j] = e.target.value))} style={{ flex: 1 }} />
              </div>
            ))}
            <label>Explanation</label>
            <textarea value={qq.explanation} onChange={(e) => upd((n) => (n.questions[k].explanation = e.target.value))} />
          </div>
        ))}

      {item.kind === "recap" && (
        <>
          <div className="field"><label>Summary</label><textarea value={c.summary} onChange={(e) => upd((n) => (n.summary = e.target.value))} /></div>
          <div className="field"><label>Notes (one per line)</label><textarea rows={6} value={lines(c.notes)} onChange={(e) => upd((n) => (n.notes = e.target.value.split("\n")))} /></div>
          <div className="field"><label>Homework (one per line)</label><textarea value={lines(c.homework)} onChange={(e) => upd((n) => (n.homework = e.target.value.split("\n")))} /></div>
          <div className="field"><label>Parent message</label><textarea rows={5} value={c.parent_message} onChange={(e) => upd((n) => (n.parent_message = e.target.value))} /></div>
        </>
      )}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            const clean = structuredClone(c);
            if (clean.slides) clean.slides.forEach((s: any) => (s.points = unlines(lines(s.points))));
            if (clean.notes) clean.notes = unlines(lines(clean.notes));
            if (clean.homework) clean.homework = unlines(lines(clean.homework));
            try { await onSave(clean); } catch (e: any) { alert(e.message); setSaving(false); }
          }}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
