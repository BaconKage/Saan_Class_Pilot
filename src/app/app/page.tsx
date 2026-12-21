"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, fmtDate, Loading, Shell, useMe } from "@/components/client";
import { Rich } from "@/components/rich";
import { Icon } from "@/components/icons";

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
  { id: "lesson", icon: "lesson", label: "Lesson slides", hint: "Visual slides with diagrams, formulas, activities and questions for the class" },
  { id: "quiz", icon: "quiz", label: "Quiz", hint: "Multiple-choice questions students answer live on their phones" },
  { id: "recap", icon: "recap", label: "Class recap", hint: "Notes, homework and a WhatsApp message for parents" },
] as const;
const IDEAS: Record<string, string[]> = {
  Science: ["The water cycle", "Photosynthesis", "Light: reflection", "Acids, bases and salts"],
  Mathematics: ["Fractions", "Area of rectangles and squares", "Linear equations in one variable", "Pythagoras theorem"],
  "Social Science": ["The Mughal Empire", "Our Constitution", "Resources and development", "Water resources"],
  Physics: ["Newton's laws of motion", "Ohm's law", "Work and energy"],
  Chemistry: ["Chemical reactions and equations", "Periodic classification", "Carbon and its compounds"],
  EVS: ["Parts of a plant", "Our water", "Food we eat"],
};
const STAGES = [
  [0, "Reading the topic and planning the lesson…"],
  [6, "Choosing the best layout for each slide…"],
  [14, "Writing slides, examples and formulas…"],
  [32, "Adding activities and questions for the class…"],
  [50, "Final touches… almost there"],
] as const;
const MAX_TOTAL = 4.2 * 1024 * 1024;

type Form = { kind: string; board: string; grade: string; subject: string; language: string; topic: string; notes: string; count: string };

/** Shrink large photos in the browser so uploads stay small and fast. */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (file.size < 500 * 1024 && file.type === "image/jpeg") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

const sizeLabel = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const fileIcon = (f: File) =>
  f.type.startsWith("image/") ? "image" : /\.pdf$/i.test(f.name) ? "file-pdf" : /\.pptx$/i.test(f.name) ? "file-slides" : "file";

export default function Create() {
  const { me } = useMe();
  const router = useRouter();
  const [f, setF] = useState<Form>({
    kind: "lesson", board: "CBSE (NCERT)", grade: "7", subject: "Science", language: "English", topic: "", notes: "", count: "7",
  });
  const [source, setSource] = useState<"topic" | "material">("topic");
  const [files, setFiles] = useState<File[]>([]);
  const [pasted, setPasted] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState("");
  const [recent, setRecent] = useState<any[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const camInput = useRef<HTMLInputElement>(null);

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
  const setKind = (kind: string) =>
    setF({ ...f, kind, count: kind === "lesson" ? "7" : kind === "quiz" ? "5" : f.count });

  async function addFiles(list: FileList | File[] | null) {
    if (!list) return;
    setErr("");
    const incoming = await Promise.all(Array.from(list).map(shrinkImage));
    setFiles((cur) => [...cur, ...incoming].slice(0, 6));
  }
  const total = files.reduce((a, x) => a + x.size, 0) + new Blob([pasted]).size;
  const tooBig = total > MAX_TOTAL;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (source === "material" && !files.length && !pasted.trim()) return setErr("Add a file or paste some text first.");
    if (source === "material" && tooBig) return setErr("The files are too large. Keep the total under 4 MB.");
    setBusy(true);
    setSecs(0);
    timer.current = setInterval(() => setSecs((s) => s + 1), 1000);
    const { topic, notes, ...keep } = f;
    localStorage.setItem("cp_form", JSON.stringify(keep));
    try {
      let id: number;
      if (source === "material") {
        const fd = new FormData();
        Object.entries(f).forEach(([k, v]) => fd.append(k, v));
        files.forEach((file) => fd.append("files", file));
        fd.append("pasted", pasted);
        const res = await fetch("/api/generate", { method: "POST", body: fd });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data?.error ||
              (res.status === 413 ? "The files are too large. Keep the total under 4 MB." :
               res.status === 504 ? "This took too long. Try fewer pages or slides." : `Request failed (${res.status}).`),
          );
        }
        id = data.id;
      } else {
        id = (await api<{ id: number }>("/api/generate", { body: { ...f, count: Number(f.count) || undefined } })).id;
      }
      router.push(`/app/item/${id}`);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    } finally {
      if (timer.current) clearInterval(timer.current);
    }
  }

  const kind = KINDS.find((k) => k.id === f.kind)!;
  const stage = [...STAGES].reverse().find(([t]) => secs >= t)?.[1] ?? STAGES[0][1];
  const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-secs / 28))));
  const ideas = IDEAS[f.subject] ?? [];

  return (
    <Shell me={me}>
      <div className="page grid2 wide-left">
        <form className="stack" onSubmit={submit}>
          <div>
            <p className="eyebrow">Good to see you, {me.user.name.split(" ")[0]}</p>
            <h1 className="display">What are we teaching today?</h1>
            <p className="muted lede">Pick what you need. It is ready in about a minute, in the language your class learns in.</p>
          </div>

          <section className="card stack">
            <div className="step-label"><span>01</span> What do you want to make?</div>
            <div className="kind-cards">
              {KINDS.map((k) => (
                <button type="button" key={k.id} className={`kind-card ${f.kind === k.id ? "on" : ""}`} onClick={() => setKind(k.id)}>
                  <span className="kind-icon"><Icon name={k.icon} size={22} /></span>
                  <span className="kind-check"><Icon name="check" size={13} strokeWidth={2.6} /></span>
                  <span className="kind-label">{k.label}</span>
                  <span className="kind-hint">{k.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="card stack">
            <div className="step-label"><span>02</span> Start from</div>
            <div className="seg">
              <button type="button" className={source === "topic" ? "on" : ""} onClick={() => setSource("topic")}><Icon name="book" size={17} />A topic or chapter</button>
              <button type="button" className={source === "material" ? "on" : ""} onClick={() => setSource("material")}><Icon name="upload" size={17} />My own material</button>
            </div>

            {source === "topic" ? (
              <>
                <div className="field">
                  <label htmlFor="topic">Chapter or topic</label>
                  <input id="topic" className="input-lg" placeholder="e.g. The water cycle, Fractions, The Mughal Empire" value={f.topic} onChange={set("topic")} required maxLength={200} />
                </div>
                {ideas.length > 0 && !f.topic && (
                  <div className="chips small">
                    <span className="muted">Try:</span>
                    {ideas.map((t) => <button type="button" key={t} className="chip" onClick={() => setF({ ...f, topic: t })}>{t}</button>)}
                  </div>
                )}
              </>
            ) : (
              <>
                <div
                  className={`dropzone ${drag ? "drag" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
                  onClick={() => fileInput.current?.click()}
                >
                  <div className="dz-icon"><Icon name="upload" size={24} /></div>
                  <div className="dz-title">Drop your files here, or click to choose</div>
                  <div className="dz-hint">Textbook pages (PDF or photos), your notes (Word), or your old slides (PowerPoint .pptx). Up to 6 files, 4 MB in total.</div>
                  <div className="row" style={{ justifyContent: "center", marginTop: 10 }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="secondary" onClick={() => fileInput.current?.click()}><Icon name="file" size={16} />Choose files</button>
                    <button type="button" className="secondary" onClick={() => camInput.current?.click()}><Icon name="camera" size={16} />Take a photo</button>
                  </div>
                  <input ref={fileInput} type="file" multiple hidden accept=".pdf,.docx,.pptx,.txt,.md,image/*"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                  <input ref={camInput} type="file" hidden accept="image/*" capture="environment"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                </div>

                {files.length > 0 && (
                  <div className="file-list">
                    {files.map((file, k) => (
                      <div key={k} className="file-row">
                        <span className="file-icon"><Icon name={fileIcon(file)} size={18} /></span>
                        <span className="file-name">{file.name}</span>
                        <span className="muted small">{sizeLabel(file.size)}</span>
                        <button type="button" className="ghost" onClick={() => setFiles(files.filter((_, j) => j !== k))} aria-label={`Remove ${file.name}`}><Icon name="x" size={16} /></button>
                      </div>
                    ))}
                    <div className={`size-meter ${tooBig ? "over" : ""}`}>
                      <i style={{ width: `${Math.min(100, (100 * total) / MAX_TOTAL)}%` }} />
                    </div>
                    <div className={`small ${tooBig ? "" : "muted"}`} style={tooBig ? { color: "var(--bad)" } : undefined}>
                      {sizeLabel(total)} of 4 MB {tooBig && "· too large: remove a file or upload fewer pages"}
                    </div>
                  </div>
                )}

                {showPaste ? (
                  <div className="field">
                    <label htmlFor="pasted">Or paste text (notes, a passage, questions)</label>
                    <textarea id="pasted" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} />
                  </div>
                ) : (
                  <button type="button" className="linkish" onClick={() => setShowPaste(true)}><Icon name="plus" size={15} />Paste text instead</button>
                )}
                <div className="field">
                  <label htmlFor="topic2">Title <span className="muted">(optional, the AI can name it)</span></label>
                  <input id="topic2" placeholder="e.g. Chapter 4: Heat" value={f.topic} onChange={set("topic")} maxLength={200} />
                </div>
              </>
            )}
          </section>

          <section className="card stack">
            <div className="step-label"><span>03</span> Your class</div>
            <div className="fields4">
              <div className="field">
                <label htmlFor="board">Board</label>
                <select id="board" value={f.board} onChange={set("board")}>{BOARDS.map((b) => <option key={b}>{b}</option>)}</select>
              </div>
              <div className="field">
                <label htmlFor="grade">Class</label>
                <select id="grade" value={f.grade} onChange={set("grade")}>{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
              </div>
              <div className="field">
                <label htmlFor="subject">Subject</label>
                <input id="subject" list="subjects" value={f.subject} onChange={set("subject")} required />
                <datalist id="subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
              </div>
              <div className="field">
                <label htmlFor="language">Language</label>
                <select id="language" value={f.language} onChange={set("language")}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
              </div>
            </div>
            <div className="fields2">
              {f.kind !== "recap" && (
                <div className="field">
                  <label htmlFor="count">{f.kind === "lesson" ? "Slides" : "Questions"}</label>
                  <select id="count" value={f.count} onChange={set("count")}>
                    {(f.kind === "lesson" ? [5, 6, 7, 8, 10, 12] : [3, 5, 8, 10, 15]).map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
              )}
              <div className="field">
                <label htmlFor="notes">Notes for the AI <span className="muted">(optional)</span></label>
                <input id="notes" placeholder="e.g. Weak class, use simple words" value={f.notes} onChange={set("notes")} maxLength={600} />
              </div>
            </div>
          </section>

          {err && <div className="alert">{err}</div>}
          {busy ? (
            <div className="card gen-progress">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <b className="row" style={{ gap: 10 }}><span className="spinner dark" />{stage}</b>
                <span className="muted">{secs}s</span>
              </div>
              <div className="size-meter" style={{ marginTop: 12 }}><i style={{ width: `${pct}%` }} /></div>
              <p className="small muted" style={{ marginBottom: 0 }}>Usually 20–60 seconds{source === "material" ? ", a little longer for big files" : ""}. Keep this page open.</p>
            </div>
          ) : (
            <button className="big full gen-btn" disabled={Boolean(me.school?.blocked) || (source === "material" && tooBig)}>
              <Icon name={kind.icon} size={20} />Create {kind.label.toLowerCase()}<Icon name="arrow-right" size={18} className="nudge" />
            </button>
          )}
        </form>

        <aside className="card recent-panel">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Recent</h2>
            <Link href="/app/library" className="small arrow-link">Library <Icon name="arrow-right" size={14} /></Link>
          </div>
          {recent.length === 0 ? (
            <div className="muted small stack" style={{ marginTop: 12 }}>
              <p>Nothing yet. A good first try:</p>
              <ol style={{ paddingLeft: 18 }}>
                <li>Create a lesson on a chapter you teach this week.</li>
                <li>Present it full screen. Try the pen on the panel.</li>
                <li>Click <b>Make quiz</b> and run it live on phones.</li>
              </ol>
            </div>
          ) : (
            recent.map((it) => (
              <Link key={it.id} href={`/app/item/${it.id}`} className="lib-item">
                <span className={`kind-dot ${it.kind}`}><Icon name={it.kind} size={17} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <Rich className="t ellipsis" text={it.title} />
                  <span className="small muted ellipsis">Class {it.grade} · {it.subject} · {fmtDate(it.created_at)}</span>
                </span>
                {it.test_mode && <span className="pill test">test</span>}
              </Link>
            ))
          )}
        </aside>
      </div>
    </Shell>
  );
}
