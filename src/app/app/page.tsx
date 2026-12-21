"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, fmtDate, Loading, Shell, useMe } from "@/components/client";

const BOARDS = [
  "CBSE (NCERT)", "ICSE", "Karnataka State Board", "Tamil Nadu State Board", "Maharashtra State Board",
  "Kerala State Board", "Telangana State Board", "Andhra Pradesh State Board", "West Bengal Board",
  "Uttar Pradesh Board", "Gujarat State Board", "IB / Cambridge",
];
const CLASSES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const SUBJECTS = [
  "Science", "Mathematics", "Social Science", "History", "Geography", "Civics", "Economics", "EVS", "English",
  "Hindi", "Kannada", "Tamil", "Physics", "Chemistry", "Biology", "Computer Science", "Accountancy", "Business Studies",
];
const LANGUAGES = [
  "English", "Hindi", "Bilingual (English + Hindi)", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi", "Bengali", "Gujarati",
];
const KINDS = [
  { id: "lesson", label: "Lesson", hint: "Slides with board activities and questions for the class" },
  { id: "quiz", label: "Quiz", hint: "Multiple-choice questions students answer on their phones" },
  { id: "recap", label: "Recap", hint: "Class notes, homework and a parent message" },
] as const;

type Form = { kind: string; board: string; grade: string; subject: string; language: string; topic: string; notes: string; count: string };

export default function Create() {
  const { me } = useMe();
  const router = useRouter();
  const [f, setF] = useState<Form>({
    kind: "lesson", board: "CBSE (NCERT)", grade: "7", subject: "Science", language: "English", topic: "", notes: "", count: "6",
  });
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState("");
  const [recent, setRecent] = useState<any[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cp_form") || "null");
      if (saved) setF((x) => ({ ...x, ...saved, topic: "", notes: "" }));
    } catch {}
  }, []);
  useEffect(() => {
    if (me?.user) api("/api/items?scope=mine").then((d) => setRecent(d.items.slice(0, 8))).catch(() => {});
  }, [me?.user]);

  if (!me?.user) return <Loading />;

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  function setKind(kind: string) {
    setF({ ...f, kind, count: kind === "lesson" ? "6" : kind === "quiz" ? "5" : f.count });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    setSecs(0);
    timer.current = setInterval(() => setSecs((s) => s + 1), 1000);
    const { topic, notes, ...keep } = f;
    localStorage.setItem("cp_form", JSON.stringify(keep));
    try {
      const r = await api<{ id: number }>("/api/generate", { body: { ...f, count: Number(f.count) || undefined } });
      router.push(`/app/item/${r.id}`);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    } finally {
      if (timer.current) clearInterval(timer.current);
    }
  }

  const kind = KINDS.find((k) => k.id === f.kind)!;

  return (
    <Shell me={me}>
      <div className="page grid2">
        <form className="card stack" onSubmit={submit}>
          <h1>Create for your class</h1>
          <div className="tabs" role="tablist">
            {KINDS.map((k) => (
              <button type="button" key={k.id} className={f.kind === k.id ? "on" : ""} onClick={() => setKind(k.id)}>
                {k.label}
              </button>
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 6 }}>{kind.hint}</p>
          <div className="fields2">
            <div className="field">
              <label>Board</label>
              <select value={f.board} onChange={set("board")}>
                {BOARDS.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Class</label>
              <select value={f.grade} onChange={set("grade")}>
                {CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
            </div>
          </div>
          <div className="fields2">
            <div className="field">
              <label>Subject</label>
              <input list="subjects" value={f.subject} onChange={set("subject")} required />
              <datalist id="subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <div className="field">
              <label>Language</label>
              <select value={f.language} onChange={set("language")}>
                {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Chapter or topic</label>
            <input placeholder="e.g. The water cycle, Fractions, The Mughal Empire" value={f.topic} onChange={set("topic")} required maxLength={200} />
          </div>
          {f.kind !== "recap" && (
            <div className="field">
              <label>{f.kind === "lesson" ? "Number of slides" : "Number of questions"}</label>
              <select value={f.count} onChange={set("count")}>
                {(f.kind === "lesson" ? [4, 5, 6, 7, 8, 10] : [3, 5, 8, 10, 15]).map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label>Notes for the AI <span className="muted">(optional)</span></label>
            <textarea placeholder="e.g. Weak class, use simple words. Include an activity with a glass of water." value={f.notes} onChange={set("notes")} maxLength={600} />
          </div>
          {err && <div className="alert">{err}</div>}
          <button className="big full" disabled={busy || Boolean(me.school?.blocked)}>
            {busy ? (<><span className="spinner" /> Writing your {kind.label.toLowerCase()}… {secs}s</>) : `Generate ${kind.label.toLowerCase()}`}
          </button>
          {busy && <p className="small muted">This usually takes 20–60 seconds. Keep this page open.</p>}
        </form>

        <div className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2>Recent</h2>
            <Link href="/app/library" className="small">Open library →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted">
              Nothing yet. Generate your first lesson on the left. Tip: after a lesson, use <b>Make quiz</b> and{" "}
              <b>Make recap</b> on the lesson page to build the rest of the class from it.
            </p>
          ) : (
            recent.map((it) => (
              <Link key={it.id} href={`/app/item/${it.id}`} className="lib-item">
                <span className={`pill ${it.kind}`}>{it.kind}</span>
                <span style={{ flex: 1 }}>
                  <span className="t">{it.title}</span><br />
                  <span className="small muted">Class {it.grade} · {it.subject} · {it.language} · {fmtDate(it.created_at)}</span>
                </span>
                {it.test_mode && <span className="pill test">test</span>}
              </Link>
            ))
          )}
        </div>
      </div>
    </Shell>
  );
}
