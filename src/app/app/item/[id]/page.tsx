"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, fmtDate, LETTERS, Loading, Shell, useMe } from "@/components/client";
import { Presenter, SlideView, lessonSlides, type Slide } from "@/components/slides";
import { plainText, Rich } from "@/components/rich";
import { Icon, WhatsAppLogo } from "@/components/icons";
import { SLIDE_ICONS, resolveSlideIcon } from "@/lib/slide-icons";
import { cleanPaper, PaperEditor, PaperView } from "@/components/paper";
import { ReportMistake } from "@/components/report-mistake";
import { ask, Menu, toast } from "@/components/ui";
import { DATA_DIAGRAMS, DIAGRAM_IDS, diagramLabels, LIBRARY, type DiagramData } from "@/lib/diagrams";
import { SIMS } from "@/lib/sims";

export default function ItemPage() {
  const { me } = useMe();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<any>(null);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [step, setStep] = useState("");
  const printBox = useRef<HTMLDivElement>(null);
  const onScreen = useRef(1); // the slide or question being shown, for "Report a mistake"
  const showing = useCallback((n: number) => { onScreen.current = n; }, []);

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
      toast(e.message, "bad");
      setBusy(null);
    }
  }
  async function startLive() {
    setBusy("live");
    try {
      const r = await api<{ code: string }>("/api/live", { body: { item_id: item.id } });
      router.push(`/app/live/${r.code}`);
    } catch (e: any) {
      toast(e.message, "bad");
      setBusy(null);
    }
  }
  async function download(what: "pdf" | "pptx") {
    if (!printBox.current) return;
    setBusy("download");
    setStep("");
    const onStep = (n: number, of: number) => setStep(`${n} of ${of}`);
    try {
      const x = await import("@/lib/export-slides");
      const title = plainText(item.title);
      if (what === "pdf") await x.slidesPdf(printBox.current, title, onStep);
      else await x.slidesPptx(printBox.current, lessonSlides(item.content, item.language), { title, meta, language: item.language }, onStep);
      toast("Saved to your downloads.");
    } catch (e) {
      console.error(e);
      toast("The file could not be made. Please try again.", "bad");
    }
    setBusy(null);
  }
  async function toggleShare() {
    try {
      await api(`/api/items/${item.id}`, { method: "PATCH", body: { shared: !item.shared } });
      setItem({ ...item, shared: !item.shared });
      toast(item.shared ? "Only you can see this now." : "Shared with teachers in your school.");
    } catch (e: any) { toast(e.message, "bad"); }
  }
  async function remove() {
    const ok = await ask({ title: "Delete this from your library?", body: <p>“<Rich text={item.title} />” will be deleted for good.{item.shared ? " Colleagues will lose it too." : ""}</p>, action: "Delete", danger: true });
    if (!ok) return;
    try {
      await api(`/api/items/${item.id}`, { method: "DELETE" });
      router.replace("/app/library");
    } catch (e: any) { toast(e.message, "bad"); }
  }
  async function saveEdits(content: any) {
    await api(`/api/items/${item.id}`, { method: "PATCH", body: { content, title: content.title } });
    setEditing(false);
    load();
  }

  const meta = `Class ${item.grade} · ${item.subject}`;

  return (
    <Shell me={me}>
      <div className="page">
        <div className="item-head noprint">
          <span className={`kind-dot big ${item.kind}`}><Icon name={item.kind} size={24} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 className="item-title"><Rich text={item.title} /></h1>
            <div className="muted small">
              {item.board} · Class {item.grade} · {item.subject} · {item.language} · {fmtDate(item.created_at)}
              {item.author ? ` · ${item.author}` : ""}
              {item.source_name ? ` · from ${item.source_name}` : ""}
              {item.test_mode && <span className="pill test" style={{ marginLeft: 8 }}>test mode content</span>}
            </div>
          </div>
        </div>

        {!editing && (
          <div className="item-toolbar noprint">
            {item.kind === "lesson" && (
              <>
                <button className="secondary" disabled={!!busy} onClick={() => makeFrom("quiz")}>
                  {busy === "quiz" ? <><span className="spinner dark" /> Making quiz…</> : <><Icon name="quiz" size={17} />Make quiz</>}
                </button>
                <button className="secondary" disabled={!!busy} onClick={() => makeFrom("recap")}>
                  {busy === "recap" ? <><span className="spinner dark" /> Making recap…</> : <><Icon name="recap" size={17} />Make recap</>}
                </button>
              </>
            )}
            {item.kind === "quiz" && (
              <button disabled={!!busy} onClick={startLive}>{busy === "live" ? <><span className="spinner" /> Starting…</> : <><Icon name="play" size={16} />Start live quiz on phones</>}</button>
            )}
            {item.can_edit && <button className="secondary" onClick={() => setEditing(true)}><Icon name="edit" size={17} />Edit</button>}
            {item.kind === "lesson" && (
              <Menu busy={!!busy} label={busy === "download" ? <><span className="spinner dark" />Preparing {step}</> : <><Icon name="download" size={17} />Download</>}>
                <button onClick={() => download("pptx")}><b>PowerPoint</b><span>Text stays editable. Diagrams and formulas come as pictures.</span></button>
                <button onClick={() => download("pdf")}><b>PDF</b><span>One slide per page, exactly as shown.</span></button>
                <button onClick={() => window.print()}><b>Print</b><span>On paper, from this computer.</span></button>
              </Menu>
            )}
            {(item.kind === "quiz" || item.kind === "recap") && <button className="secondary" onClick={() => window.print()}><Icon name="print" size={17} />Print</button>}
            <div style={{ flex: 1 }} />
            {item.can_edit && item.school_id && (
              <label className="share-toggle">
                <input type="checkbox" className="switch" checked={item.shared} onChange={toggleShare} />
                Share with my school
              </label>
            )}
          </div>
        )}

        {editing ? (
          <Editor item={item} meta={meta} onCancel={() => setEditing(false)} onSave={saveEdits} />
        ) : item.kind === "lesson" ? (
          <>
            <Presenter lesson={item.content} meta={meta} language={item.language} onSlide={showing} />
            <div className="print-only" ref={printBox} aria-hidden inert>
              {lessonSlides(item.content, item.language).map((s, k, all) => (
                <div key={k} className="stage th-classic"><SlideView s={s} index={k} total={all.length} meta={meta} animate={false} language={item.language} /></div>
              ))}
            </div>
          </>
        ) : item.kind === "quiz" ? (
          <QuizPractice c={item.content} onQuestion={showing} />
        ) : item.kind === "paper" ? (
          <PaperView paper={item.content} info={{ school: me.school?.name ?? "", grade: item.grade, subject: item.subject }} />
        ) : (
          <RecapView c={item.content} />
        )}

        {!editing && (
          <div className="item-foot noprint">
            {/* The paper screen already carries its own reminder beside the paper. */}
            <p className="small muted">
              {item.kind === "recap" ? "AI can make mistakes. Read this before you share it with parents."
                : item.kind !== "paper" && `AI can make mistakes. Read this ${item.kind} before you use it in class.`}
            </p>
            <ReportMistake item={item} company={[...new Set([me.brand?.partner_name, "SAAN"])].filter(Boolean).join(" and ")} at={() => (item.kind === "lesson" || item.kind === "quiz" ? onScreen.current : null)} />
            {item.can_edit && <button className="danger ghost" onClick={remove}><Icon name="trash" size={16} />Delete</button>}
          </div>
        )}
      </div>
    </Shell>
  );
}

/* ---------------- Quiz on the board (no phones) ---------------- */
function QuizPractice({ c, onQuestion }: { c: any; onQuestion: (n: number) => void }) {
  const qs: any[] = c.questions ?? [];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  useEffect(() => onQuestion(i + 1), [i, onQuestion]);
  const qq = qs[i];
  if (!qq) return <div className="card">This quiz has no questions.</div>;
  function pick(k: number) {
    if (picked !== null) return;
    setPicked(k);
    if (k === qq.answer_index) setScore((s) => s + 1);
  }
  return (
    <div className="card qboard quiz-board">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="pill">Question {i + 1} of {qs.length}</span>
        <span className="muted">Class score <b>{score}</b></span>
      </div>
      <div className="quiz-progress"><i style={{ width: `${((i + (picked !== null ? 1 : 0)) / qs.length) * 100}%` }} /></div>
      <h2 style={{ marginTop: 14 }}><Rich text={qq.question} /></h2>
      <div className="options">
        {qq.options.map((o: string, k: number) => (
          <button
            key={k}
            className={`opt ${picked !== null && k === qq.answer_index ? "right" : ""} ${picked === k && k !== qq.answer_index ? "wrong" : ""}`}
            onClick={() => pick(k)}
          >
            <span className="letter">{LETTERS[k]}</span><Rich text={o} />
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className={`alert ${picked === qq.answer_index ? "good" : ""}`} style={{ marginTop: 16, fontSize: "1.1rem" }}>
          <b>{picked === qq.answer_index ? "Correct! " : `The answer is ${LETTERS[qq.answer_index]}. `}</b><Rich text={qq.explanation} />
        </div>
      )}
      <div className="row noprint" style={{ marginTop: 18, justifyContent: "space-between" }}>
        <span className="small muted">Tap an answer on the panel to practise with the class. For phones, use “Start live quiz”.</span>
        {picked !== null && i < qs.length - 1 && (
          <button className="big" onClick={() => { setI(i + 1); setPicked(null); }}>Next question<Icon name="arrow-right" size={18} className="nudge" /></button>
        )}
        {picked !== null && i === qs.length - 1 && (
          <button className="big secondary" onClick={() => { setI(0); setPicked(null); setScore(0); }}><Icon name="reset" size={17} />Restart</button>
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
      {done ? <><Icon name="check" size={16} strokeWidth={2.4} />Copied</> : <><Icon name="copy" size={16} />{label}</>}
    </button>
  );
}

function RecapView({ c }: { c: any }) {
  const notesText = plainText(
    `${c.title}\n\n${c.summary}\n\nNotes:\n${(c.notes ?? []).map((n: string, k: number) => `${k + 1}. ${n}`).join("\n")}` +
      `\n\nKey words:\n${(c.key_terms ?? []).map((t: any) => `- ${t.term}: ${t.meaning}`).join("\n")}` +
      `\n\nHomework:\n${(c.homework ?? []).map((h: string, k: number) => `${k + 1}. ${h}`).join("\n")}`,
  );
  return (
    <div className="recap-grid">
      <div className="card stack">
        <p className="recap-summary"><Rich text={c.summary} /></p>
        <h3 className="h-icon"><Icon name="book" size={18} />Notes for the notebook</h3>
        <ol className="recap-notes">{(c.notes ?? []).map((n: string, k: number) => <li key={k}><Rich text={n} /></li>)}</ol>
        <h3 className="h-icon"><Icon name="key" size={18} />Key words</h3>
        <div className="recap-terms">
          {(c.key_terms ?? []).map((t: any, k: number) => (
            <div key={k} className="recap-term"><b><Rich text={t.term} /></b><Rich className="rt-meaning" text={t.meaning} /></div>
          ))}
        </div>
        <h3 className="h-icon"><Icon name="home" size={18} />Homework</h3>
        <ol>{(c.homework ?? []).map((h: string, k: number) => <li key={k}><Rich text={h} /></li>)}</ol>
        <div className="noprint"><CopyButton text={notesText} label="Copy notes and homework" /></div>
      </div>
      <div className="card stack">
        <h3 className="h-icon"><Icon name="chat" size={18} />Message for parents</h3>
        <div className="wa-bubble">{plainText(c.parent_message)}</div>
        <div className="row noprint">
          <CopyButton text={plainText(c.parent_message)} label="Copy for WhatsApp" />
          <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(plainText(c.parent_message))}`} target="_blank" rel="noreferrer">
            <WhatsAppLogo size={17} />Open in WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Editor (with live slide preview) ---------------- */
const lines = (a: string[] | undefined) => (a ?? []).join("\n");
const toLines = (s: string) => s.split("\n");
const clean = (a: string[] | undefined) => (a ?? []).map((x) => x.trim()).filter(Boolean);

const LAYOUT_OPTIONS: [string, string][] = [
  ["intro", "Title / hook"], ["bullets", "Key points"], ["cycle", "Cycle diagram"], ["steps", "Steps / process"],
  ["compare", "Comparison"], ["formula", "Formula"], ["fact", "Big fact"], ["example", "Worked example"],
  ["diagram", "Diagram or chart"], ["simulation", "Simulation"], ["activity", "Activity + timer"], ["summary", "Summary"],
];

function blankSlide(): Slide {
  return {
    layout: "bullets", icon: "bulb", heading: "New slide", subheading: "", points: ["First point"], steps: [],
    compare: { left_title: "", right_title: "", rows: [] }, formula: { latex: "", caption: "", terms: [] },
    fact: { value: "", label: "" }, activity_minutes: 0, ask_the_class: "", board_activity: "", visual_idea: "",
  };
}

function Editor({ item, meta, onCancel, onSave }: { item: any; meta: string; onCancel: () => void; onSave: (c: any) => Promise<void> }) {
  const [c, setC] = useState<any>(() => structuredClone(item.content));
  const [saving, setSaving] = useState(false);
  const upd = (fn: (x: any) => void) => setC((prev: any) => { const n = structuredClone(prev); fn(n); return n; });

  async function save() {
    setSaving(true);
    const out = structuredClone(c);
    if (out.slides) {
      out.slides.forEach((s: any) => {
        s.points = clean(s.points);
        s.steps = (s.steps ?? []).filter((x: any) => x.title?.trim() || x.detail?.trim());
        if (s.compare) s.compare.rows = (s.compare.rows ?? []).filter((r: any) => r.left?.trim() || r.right?.trim());
        if (s.formula) s.formula.terms = (s.formula.terms ?? []).filter((t: any) => t.symbol?.trim());
      });
    }
    if (item.kind === "paper") cleanPaper(out);
    if (out.notes) out.notes = clean(out.notes);
    if (out.homework) out.homework = clean(out.homework);
    if (out.learning_objectives) out.learning_objectives = clean(out.learning_objectives);
    try { await onSave(out); toast("Changes saved."); } catch (e: any) { toast(e.message, "bad"); setSaving(false); }
  }

  const bar = (
    <div className="row editor-bar">
      <b style={{ flex: 1 }}>Editing: <Rich text={c.title} /></b>
      <span className="small muted">Tip: write maths as <code>$\frac{"{"}1{"}"}{"{"}2{"}"}$</code> or <code>$x^2$</code>, chemistry as <code>$\ce{"{"}H2O{"}"}$</code></span>
      <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      <button type="button" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save changes"}</button>
    </div>
  );

  return (
    <div className="stack">
      {bar}
      <div className="card stack">
        <div className="field">
          <label>Title</label>
          <input value={c.title} onChange={(e) => upd((n) => (n.title = e.target.value))} />
        </div>
        {(item.kind === "lesson" || item.kind === "recap") && (
          <div className="field">
            <label>Summary</label>
            <textarea rows={2} value={c.summary} onChange={(e) => upd((n) => (n.summary = e.target.value))} />
          </div>
        )}
      </div>

      {item.kind === "lesson" && (
        <>
          {(c.slides ?? []).map((s: any, k: number) => (
            <SlideEditor key={k} s={s} k={k} count={c.slides.length} meta={meta} language={item.language}
              set={(fn) => upd((n) => fn(n.slides[k]))}
              move={(d) => upd((n) => { const [x] = n.slides.splice(k, 1); n.slides.splice(k + d, 0, x); })}
              remove={() => upd((n) => n.slides.splice(k, 1))}
              duplicate={() => upd((n) => n.slides.splice(k + 1, 0, structuredClone(n.slides[k])))} />
          ))}
          <button type="button" className="secondary" onClick={() => upd((n) => n.slides.push(blankSlide()))}><Icon name="plus" size={17} />Add slide</button>
        </>
      )}

      {item.kind === "quiz" &&
        (c.questions ?? []).map((qq: any, k: number) => (
          <div key={k} className="card stack">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Question {k + 1}</b>
              <button type="button" className="ghost" onClick={() => upd((n) => n.questions.splice(k, 1))}>Remove</button>
            </div>
            <input value={qq.question} onChange={(e) => upd((n) => (n.questions[k].question = e.target.value))} />
            <div className="preview-line"><Rich text={qq.question} /></div>
            {qq.options.map((o: string, j: number) => (
              <div key={j} className="row" style={{ flexWrap: "nowrap" }}>
                <input type="radio" name={`ans${k}`} checked={qq.answer_index === j} onChange={() => upd((n) => (n.questions[k].answer_index = j))} style={{ width: "auto" }} title="Correct answer" />
                <b>{LETTERS[j]}</b>
                <input value={o} onChange={(e) => upd((n) => (n.questions[k].options[j] = e.target.value))} style={{ flex: 1 }} />
              </div>
            ))}
            <div className="field"><label>Explanation</label>
              <textarea value={qq.explanation} onChange={(e) => upd((n) => (n.questions[k].explanation = e.target.value))} /></div>
            <div className="field"><label>Idea it tests <span className="muted">(used on the Progress page)</span></label>
              <input value={qq.concept ?? ""} placeholder="e.g. Series circuits" onChange={(e) => upd((n) => (n.questions[k].concept = e.target.value))} /></div>
          </div>
        ))}

      {item.kind === "paper" && <PaperEditor c={c} upd={upd} />}

      {item.kind === "recap" && (
        <div className="card stack">
          <div className="field"><label>Notes (one per line)</label><textarea rows={7} value={lines(c.notes)} onChange={(e) => upd((n) => (n.notes = toLines(e.target.value)))} /></div>
          <div className="field"><label>Homework (one per line)</label><textarea rows={4} value={lines(c.homework)} onChange={(e) => upd((n) => (n.homework = toLines(e.target.value)))} /></div>
          <div className="field"><label>Parent message</label><textarea rows={5} value={c.parent_message} onChange={(e) => upd((n) => (n.parent_message = e.target.value))} /></div>
        </div>
      )}
      {bar}
    </div>
  );
}

function SlideEditor({ s, k, count, meta, language, set, move, remove, duplicate }: {
  s: any; k: number; count: number; meta: string; language?: string; set: (fn: (s: any) => void) => void;
  move: (d: number) => void; remove: () => void; duplicate: () => void;
}) {
  const layout = s.layout || "bullets";
  const steps: { title: string; detail: string }[] = s.steps ?? [];
  const cmp = s.compare ?? { left_title: "", right_title: "", rows: [] };
  const fm = s.formula ?? { latex: "", caption: "", terms: [] };
  const usesPoints = ["intro", "bullets", "formula", "fact", "example", "simulation", "activity", "summary", "diagram", "compare"].includes(layout);
  const usesSteps = ["cycle", "steps", "example"].includes(layout);
  const pointsLabel =
    layout === "example" ? "Final answer" : layout === "activity" ? "Instructions (one per line)" : layout === "simulation" ? "Things to try (one per line)" :
    layout === "diagram" ? "Points to explain (teacher notes, one per line)" : layout === "compare" ? "Extra line under the table (optional)" :
    layout === "fact" || layout === "formula" ? "Extra lines (optional, one per line)" : "Points (one per line)";

  return (
    <div className="card slide-editor">
      <div className="se-fields stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <b>Slide {k + 1}</b>
          <div className="row" style={{ gap: 2 }}>
            <button type="button" className="ghost" disabled={k === 0} onClick={() => move(-1)} title="Move up" aria-label="Move up"><Icon name="chevron-up" size={17} /></button>
            <button type="button" className="ghost" disabled={k === count - 1} onClick={() => move(1)} title="Move down" aria-label="Move down"><Icon name="chevron-down" size={17} /></button>
            <button type="button" className="ghost" onClick={duplicate}>Duplicate</button>
            <button type="button" className="ghost" onClick={remove}>Remove</button>
          </div>
        </div>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <div className="field" style={{ width: 190 }}>
            <label>Icon</label>
            <div className="icon-pick">
              <span className="icon-pick-preview"><Icon name={resolveSlideIcon(s.icon, layout)} size={20} /></span>
              <select value={resolveSlideIcon(s.icon, layout)} onChange={(e) => set((x) => (x.icon = e.target.value))}>
                {SLIDE_ICONS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="field" style={{ flex: 1, marginTop: 0 }}>
            <label>Layout</label>
            <select value={layout} onChange={(e) => set((x) => (x.layout = e.target.value))}>
              {LAYOUT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="field"><label>Heading</label><input value={s.heading} onChange={(e) => set((x) => (x.heading = e.target.value))} /></div>
        {(layout === "intro" || layout === "example" || layout === "bullets") && (
          <div className="field">
            <label>{layout === "example" ? "Problem" : layout === "intro" ? "Hook question" : "Subheading (optional)"}</label>
            <textarea rows={2} value={s.subheading ?? ""} onChange={(e) => set((x) => (x.subheading = e.target.value))} />
          </div>
        )}
        {usesPoints && (
          <div className="field"><label>{pointsLabel}</label>
            <textarea rows={layout === "example" || layout === "compare" ? 1 : layout === "diagram" ? 3 : 4} value={lines(s.points)} onChange={(e) => set((x) => (x.points = toLines(e.target.value)))} />
          </div>
        )}
        {usesSteps && (
          <div className="field">
            <label>{layout === "cycle" ? "Stages" : layout === "example" ? "Solution steps" : "Steps"}</label>
            {steps.map((st, j) => (
              <div key={j} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
                <input placeholder="Title" value={st.title} style={{ width: "35%" }} onChange={(e) => set((x) => (x.steps[j].title = e.target.value))} />
                <input placeholder="Detail" value={st.detail} style={{ flex: 1 }} onChange={(e) => set((x) => (x.steps[j].detail = e.target.value))} />
                <button type="button" className="ghost" onClick={() => set((x) => x.steps.splice(j, 1))} aria-label="Remove step"><Icon name="x" size={16} /></button>
              </div>
            ))}
            <button type="button" className="linkish" onClick={() => set((x) => (x.steps = [...(x.steps ?? []), { title: "", detail: "" }]))}><Icon name="plus" size={15} />Add step</button>
          </div>
        )}
        {layout === "compare" && (
          <div className="field">
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <input placeholder="Left title" value={cmp.left_title} onChange={(e) => set((x) => { x.compare = { ...cmp, ...x.compare, left_title: e.target.value }; })} />
              <input placeholder="Right title" value={cmp.right_title} onChange={(e) => set((x) => { x.compare = { ...cmp, ...x.compare, right_title: e.target.value }; })} />
            </div>
            {cmp.rows.map((r: any, j: number) => (
              <div key={j} className="row" style={{ flexWrap: "nowrap", marginTop: 6 }}>
                <input value={r.left} onChange={(e) => set((x) => (x.compare.rows[j].left = e.target.value))} />
                <input value={r.right} onChange={(e) => set((x) => (x.compare.rows[j].right = e.target.value))} />
                <button type="button" className="ghost" onClick={() => set((x) => x.compare.rows.splice(j, 1))} aria-label="Remove row"><Icon name="x" size={16} /></button>
              </div>
            ))}
            <button type="button" className="linkish" style={{ marginTop: 6 }} onClick={() => set((x) => { x.compare = { ...cmp, ...x.compare }; x.compare.rows = [...(x.compare.rows ?? []), { left: "", right: "" }]; })}><Icon name="plus" size={15} />Add row</button>
          </div>
        )}
        {layout === "formula" && (
          <>
            <div className="field"><label>Formula (LaTeX, e.g. <code>A = l \times b</code>)</label>
              <input value={fm.latex} onChange={(e) => set((x) => { x.formula = { ...fm, ...x.formula, latex: e.target.value }; })} className="mono" />
            </div>
            <div className="field"><label>What it means</label>
              <input value={fm.caption} onChange={(e) => set((x) => { x.formula = { ...fm, ...x.formula, caption: e.target.value }; })} />
            </div>
            <div className="field"><label>Symbols</label>
              {fm.terms.map((t: any, j: number) => (
                <div key={j} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
                  <input placeholder="Symbol" value={t.symbol} style={{ width: 110 }} onChange={(e) => set((x) => (x.formula.terms[j].symbol = e.target.value))} />
                  <input placeholder="Meaning" value={t.meaning} style={{ flex: 1 }} onChange={(e) => set((x) => (x.formula.terms[j].meaning = e.target.value))} />
                  <button type="button" className="ghost" onClick={() => set((x) => x.formula.terms.splice(j, 1))} aria-label="Remove symbol"><Icon name="x" size={16} /></button>
                </div>
              ))}
              <button type="button" className="linkish" onClick={() => set((x) => { x.formula = { ...fm, ...x.formula }; x.formula.terms = [...(x.formula.terms ?? []), { symbol: "", meaning: "" }]; })}><Icon name="plus" size={15} />Add symbol</button>
            </div>
          </>
        )}
        {layout === "diagram" && <DiagramFields d={s.diagram} set={(d) => set((x) => (x.diagram = d))} />}
        {layout === "simulation" && (
          <div className="field">
            <label>Simulation</label>
            <select value={s.simulation ?? ""} onChange={(e) => set((x) => (x.simulation = e.target.value))}>
              <option value="">Choose one…</option>
              {Object.entries(SIMS).sort((a, b) => a[1].title.localeCompare(b[1].title)).map(([id, x]) => <option key={id} value={id}>{x.title}</option>)}
            </select>
            {SIMS[s.simulation] && <p className="small muted">{SIMS[s.simulation].about}. Needs internet on the panel.</p>}
          </div>
        )}
        {layout === "fact" && (
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <div className="field" style={{ width: 160 }}><label>Big value</label><input value={s.fact?.value ?? ""} onChange={(e) => set((x) => { x.fact = { label: "", ...x.fact, value: e.target.value }; })} /></div>
            <div className="field" style={{ flex: 1, marginTop: 0 }}><label>Label</label><input value={s.fact?.label ?? ""} onChange={(e) => set((x) => { x.fact = { value: "", ...x.fact, label: e.target.value }; })} /></div>
          </div>
        )}
        {layout === "activity" && (
          <div className="field" style={{ width: 160 }}><label>Timer (minutes)</label>
            <input type="number" min={1} max={30} value={s.activity_minutes || 3} onChange={(e) => set((x) => (x.activity_minutes = Number(e.target.value)))} />
          </div>
        )}
        <div className="fields2">
          <div className="field"><label>Ask the class</label><textarea rows={2} value={s.ask_the_class ?? ""} onChange={(e) => set((x) => (x.ask_the_class = e.target.value))} /></div>
          <div className="field"><label>Board activity (teacher note)</label><textarea rows={2} value={s.board_activity ?? ""} onChange={(e) => set((x) => (x.board_activity = e.target.value))} /></div>
        </div>
      </div>
      <div className="se-preview">
        <div className="small muted" style={{ marginBottom: 6 }}>Live preview</div>
        <div className="stage th-classic">
          <SlideView s={{ ...s, layout, points: clean(s.points) }} index={k} total={count} meta={meta} language={language} />
        </div>
      </div>
    </div>
  );
}

/** Choose a picture or chart and change its words or numbers. */
function DiagramFields({ d, set }: { d?: DiagramData; set: (d: DiagramData) => void }) {
  const lib = d && LIBRARY[d.name];
  const labels = d ? diagramLabels(d) : [];
  const items = d?.items ?? [];
  const curves = d?.curves ?? [];
  const grouped = d?.name === "tree" || d?.name === "venn";
  const titleCount = d?.name === "graph" || d?.name === "venn" ? 2 : d?.name === "bar-chart" ? 1 : 0;
  const titleLabel = d?.name === "graph" ? ["Across (x)", "Up (y)"] : d?.name === "venn" ? ["Left circle", "Right circle"] : ["What the bars measure"];
  const START: Record<string, Partial<DiagramData>> = {
    graph: { curves: [{ expression: "x^2", label: "$y = x^2$" }], x_range: [-5, 5], titles: ["x", "y"] },
    "bar-chart": { items: [{ label: "First", value: 4, group: "" }, { label: "Second", value: 7, group: "" }], titles: ["Number"] },
    "pie-chart": { items: [{ label: "First", value: 60, group: "" }, { label: "Second", value: 40, group: "" }] },
    "number-line": { x_range: [0, 10], items: [{ label: "4", value: 4, group: "" }] },
    fractions: { items: [{ label: "1/2", value: 0, group: "" }, { label: "3/4", value: 0, group: "" }] },
    pyramid: { items: ["Top", "Middle", "Base"].map((label) => ({ label, value: 0, group: "" })) },
    tree: { items: [{ label: "Animals", value: 0, group: "" }, { label: "With backbone", value: 0, group: "Animals" }, { label: "Without backbone", value: 0, group: "Animals" }] },
    venn: { titles: ["Left", "Right"], items: [{ label: "Only left", value: 0, group: "left" }, { label: "Both", value: 0, group: "both" }, { label: "Only right", value: 0, group: "right" }] },
  };
  const patch = (x: Partial<DiagramData>) => set({ ...d!, ...x });
  const range = (key: "x_range" | "y_range", i: number, v: string) => {
    const r = [...(d?.[key]?.length === 2 ? d[key]! : [0, 10])];
    r[i] = Number(v);
    patch({ [key]: r });
  };
  return (
    <>
      <div className="field">
        <label>Picture or chart</label>
        <select value={d?.name ?? ""} onChange={(e) => set({ name: e.target.value, ...START[e.target.value] })}>
          <option value="" disabled>Choose one…</option>
          <optgroup label="Labelled pictures">{DIAGRAM_IDS.filter((x) => LIBRARY[x]).map((x) => <option key={x} value={x}>{LIBRARY[x].title}</option>)}</optgroup>
          <optgroup label="Charts from your numbers">{DIAGRAM_IDS.filter((x) => DATA_DIAGRAMS[x]).map((x) => <option key={x} value={x}>{DATA_DIAGRAMS[x].title}</option>)}</optgroup>
        </select>
      </div>
      {lib && (
        <div className="field">
          <label>Labels</label>
          <div className="label-grid">
            {Object.entries(lib.parts).map(([part, [name]]) => {
              const on = labels.find((l) => l.part === part);
              return (
                <div key={part} className="row" style={{ flexWrap: "nowrap", gap: 8 }}>
                  <input type="checkbox" aria-label={`Show ${name}`} checked={!!on} onChange={() => {
                    const next = on ? labels.filter((l) => l.part !== part) : [...labels, { part, text: name }];
                    if (next.length) patch({ labels: next });
                  }} />
                  <input aria-label={`Label for ${name}`} value={on?.text ?? ""} placeholder={name} disabled={!on}
                    onChange={(e) => patch({ labels: labels.map((l) => (l.part === part ? { ...l, text: e.target.value || " " } : l)) })} />
                </div>
              );
            })}
          </div>
        </div>
      )}
      {d?.name === "graph" && (
        <div className="field">
          <label>Curves <span className="muted">(write y as a function of x, e.g. x^2-3*x+2, sin(x))</span></label>
          {curves.map((c, j) => (
            <div key={j} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
              <input className="mono" value={c.expression} aria-label="Function of x" onChange={(e) => patch({ curves: curves.map((y, n) => (n === j ? { ...y, expression: e.target.value } : y)) })} />
              <input value={c.label} placeholder="Name on the graph" onChange={(e) => patch({ curves: curves.map((y, n) => (n === j ? { ...y, label: e.target.value } : y)) })} />
              <button type="button" className="ghost" aria-label="Remove curve" onClick={() => patch({ curves: curves.filter((_, n) => n !== j) })}><Icon name="x" size={16} /></button>
            </div>
          ))}
          {curves.length < 3 && <button type="button" className="linkish" onClick={() => patch({ curves: [...curves, { expression: "x", label: "$y = x$" }] })}><Icon name="plus" size={15} />Add curve</button>}
        </div>
      )}
      {(d?.name === "graph" || d?.name === "number-line") && (
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <div className="field"><label>{d.name === "graph" ? "x from" : "From"}</label><input type="number" value={d.x_range?.[0] ?? 0} onChange={(e) => range("x_range", 0, e.target.value)} /></div>
          <div className="field" style={{ marginTop: 0 }}><label>{d.name === "graph" ? "x to" : "To"}</label><input type="number" value={d.x_range?.[1] ?? 10} onChange={(e) => range("x_range", 1, e.target.value)} /></div>
        </div>
      )}
      {titleCount > 0 && (
        <div className="row" style={{ flexWrap: "nowrap" }}>
          {Array.from({ length: titleCount }, (_, j) => (
            <div key={j} className="field" style={{ flex: 1, marginTop: 0 }}><label>{titleLabel[j]}</label>
              <input value={d?.titles?.[j] ?? ""} onChange={(e) => { const x = [...(d?.titles ?? [])]; while (x.length < titleCount) x.push(""); x[j] = e.target.value; patch({ titles: x }); }} /></div>
          ))}
        </div>
      )}
      {d && !lib && (
        <div className="field">
          <label>{d.name === "graph" ? "Points to mark (name, x, y)" : grouped ? "Entries (name, group)" : "Entries"}</label>
          {items.map((it, j) => {
            const put = (x: Partial<typeof it>) => patch({ items: items.map((y, n) => (n === j ? { ...y, ...x } : y)) });
            return (
              <div key={j} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
                <input value={it.label} aria-label="Name" style={{ flex: 2 }} onChange={(e) => put({ label: e.target.value })} />
                {(["graph", "bar-chart", "pie-chart", "number-line"].includes(d.name)) && <input type="number" step="any" aria-label="Value" value={it.value} style={{ flex: 1 }} onChange={(e) => put({ value: Number(e.target.value) })} />}
                {d.name === "graph" && <input aria-label="y" value={it.group} style={{ flex: 1 }} onChange={(e) => put({ group: e.target.value })} />}
                {d.name === "venn" && (
                  <select aria-label="Where" value={it.group} style={{ flex: 1 }} onChange={(e) => put({ group: e.target.value })}>
                    <option value="left">Left only</option><option value="both">Both</option><option value="right">Right only</option>
                  </select>
                )}
                {d.name === "tree" && j > 0 && (
                  <select aria-label="Under" value={it.group} style={{ flex: 1 }} onChange={(e) => put({ group: e.target.value })}>
                    {items.filter((_, n) => n !== j).map((x, n) => <option key={n} value={x.label}>under {x.label}</option>)}
                  </select>
                )}
                <button type="button" className="ghost" aria-label="Remove entry" onClick={() => patch({ items: items.filter((_, n) => n !== j) })}><Icon name="x" size={16} /></button>
              </div>
            );
          })}
          <button type="button" className="linkish" onClick={() => patch({ items: [...items, { label: "New", value: 1, group: d.name === "venn" ? "both" : d.name === "tree" ? items[0]?.label ?? "" : d.name === "graph" ? "1" : "" }] })}><Icon name="plus" size={15} />Add entry</button>
        </div>
      )}
    </>
  );
}
