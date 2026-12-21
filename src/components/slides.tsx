"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Formula, Rich } from "./rich";

/* ============================================================================
   Slide model
   ========================================================================== */
export interface Slide {
  layout: string;
  icon?: string;
  heading: string;
  subheading?: string;
  points?: string[];
  steps?: { title: string; detail: string }[];
  compare?: { left_title: string; right_title: string; rows: { left: string; right: string }[] };
  formula?: { latex: string; caption: string; terms: { symbol: string; meaning: string }[] };
  fact?: { value: string; label: string };
  activity_minutes?: number;
  ask_the_class?: string;
  board_activity?: string;
  visual_idea?: string;
  terms?: { term: string; meaning: string }[]; // synthesized "key words" slide
}

/** Turn a stored lesson (new or older format) into the slides to present. */
export function lessonSlides(c: any): Slide[] {
  const raw: Slide[] = (c?.slides ?? []).map((s: any) => ({ ...s, layout: s.layout || "bullets" }));
  const slides = [...raw];
  if (!raw[0] || raw[0].layout !== "intro") {
    slides.unshift({
      layout: "intro", icon: "📘", heading: c?.title ?? "Lesson", subheading: c?.summary ?? "",
      points: c?.learning_objectives ?? [],
    });
  }
  if (c?.key_terms?.length) slides.push({ layout: "terms", icon: "🔑", heading: "Words to remember", terms: c.key_terms });
  return slides;
}

/** How many items a slide reveals one by one in step-by-step mode. */
export function revealCount(s: Slide) {
  switch (s.layout) {
    case "bullets": case "summary": case "activity": return s.points?.length ?? 0;
    case "cycle": case "steps": return s.steps?.length ?? 0;
    case "example": return (s.steps?.length ?? 0) + (s.points?.length ? 1 : 0);
    case "compare": return s.compare?.rows?.length ?? 0;
    case "fact": return 1 + (s.points?.length ?? 0);
    case "terms": return s.terms?.length ?? 0;
    default: return 0;
  }
}

export const THEMES = [
  { id: "classic", label: "Classic" },
  { id: "chalk", label: "Chalkboard" },
  { id: "ocean", label: "Night" },
  { id: "sunny", label: "Sunny" },
];

/* ============================================================================
   One slide (scales with its container: all sizes are in cqw units)
   ========================================================================== */
export function SlideView({
  s, index, total, meta, shown = Infinity,
}: { s: Slide; index: number; total: number; meta?: string; shown?: number }) {
  const rv = (k: number) => `rv ${k < shown ? "" : "off"}`;
  const header = s.layout !== "intro" && (
    <header className="sl-head">
      {s.icon && <span className="sl-icon">{s.icon}</span>}
      <div>
        <h2 className="sl-title"><Rich text={s.heading} /></h2>
        {s.subheading && s.layout !== "example" && <p className="sl-sub"><Rich text={s.subheading} /></p>}
      </div>
    </header>
  );

  let body: ReactNode = null;
  switch (s.layout) {
    case "intro":
      body = (
        <div className="ly-intro">
          <div className="intro-icon">{s.icon || "📘"}</div>
          <div className="intro-kicker">{meta}</div>
          <h1 className="intro-title"><Rich text={s.heading} /></h1>
          {s.subheading && <div className="intro-hook"><span>🤔</span><Rich text={s.subheading} /></div>}
          {!!s.points?.length && (
            <ul className="intro-points">{s.points.map((p, k) => <li key={k}><Rich text={p} /></li>)}</ul>
          )}
        </div>
      );
      break;

    case "cycle":
      body = <Cycle s={s} shown={shown} />;
      break;

    case "steps":
      body = (
        <div className="ly-steps">
          {(s.steps ?? []).map((st, k) => (
            <div key={k} className={`step-wrap ${rv(k)}`}>
              <div className="step-card">
                <span className="step-num">{k + 1}</span>
                <div className="step-title"><Rich text={st.title} /></div>
                <div className="step-detail"><Rich text={st.detail} /></div>
              </div>
              {k < (s.steps?.length ?? 0) - 1 && <span className="step-arrow">➜</span>}
            </div>
          ))}
        </div>
      );
      break;

    case "compare": {
      const c = s.compare;
      body = (
        <div className="ly-compare">
          <div className="cmp-head left"><Rich text={c?.left_title} /></div>
          <div className="cmp-vs">vs</div>
          <div className="cmp-head right"><Rich text={c?.right_title} /></div>
          {(c?.rows ?? []).map((r, k) => (
            <div key={k} className={`cmp-row ${rv(k)}`}>
              <div className="cmp-cell left"><Rich text={r.left} /></div>
              <div className="cmp-mid" />
              <div className="cmp-cell right"><Rich text={r.right} /></div>
            </div>
          ))}
        </div>
      );
      break;
    }

    case "formula": {
      const f = s.formula;
      body = (
        <div className="ly-formula">
          <div className="formula-card">
            {f?.latex ? <Formula latex={f.latex} className="formula-main" /> : null}
            {f?.caption && <div className="formula-caption"><Rich text={f.caption} /></div>}
          </div>
          {!!f?.terms?.length && (
            <div className="formula-terms">
              <span className="where">where</span>
              {f.terms.map((t, k) => (
                <div key={k} className="term">
                  <Formula latex={t.symbol} className="term-sym" />
                  <span className="term-eq">=</span>
                  <Rich text={t.meaning} className="term-meaning" />
                </div>
              ))}
            </div>
          )}
          {!!s.points?.length && <ul className="sl-list small">{s.points.map((p, k) => <li key={k}><Rich text={p} /></li>)}</ul>}
        </div>
      );
      break;
    }

    case "fact":
      body = (
        <div className="ly-fact">
          <div className={`fact-value ${rv(0)}`}><Rich text={s.fact?.value} /></div>
          <div className={`fact-label ${rv(0)}`}><Rich text={s.fact?.label} /></div>
          {(s.points ?? []).map((p, k) => <p key={k} className={`fact-point ${rv(k + 1)}`}><Rich text={p} /></p>)}
        </div>
      );
      break;

    case "example":
      body = (
        <div className="ly-example">
          <div className="ex-problem">
            <div className="ex-label">Problem</div>
            <Rich text={s.subheading} as="div" />
          </div>
          <div className="ex-solution">
            {(s.steps ?? []).map((st, k) => (
              <div key={k} className={`ex-step ${rv(k)}`}>
                <span className="ex-num">{k + 1}</span>
                <div>
                  <div className="ex-step-title"><Rich text={st.title} /></div>
                  <div className="ex-step-detail"><Rich text={st.detail} /></div>
                </div>
              </div>
            ))}
            {!!s.points?.length && (
              <div className={`ex-answer ${rv(s.steps?.length ?? 0)}`}>✔ <Rich text={s.points[0]} /></div>
            )}
          </div>
        </div>
      );
      break;

    case "activity":
      body = (
        <div className="ly-activity">
          <ol className="act-list">
            {(s.points ?? []).map((p, k) => <li key={k} className={rv(k)}><Rich text={p} /></li>)}
          </ol>
          <Timer minutes={s.activity_minutes || 3} />
        </div>
      );
      break;

    case "summary":
      body = (
        <ul className="ly-summary">
          {(s.points ?? []).map((p, k) => <li key={k} className={rv(k)}><span className="tick">✓</span><Rich text={p} /></li>)}
        </ul>
      );
      break;

    case "terms":
      body = (
        <div className="ly-terms">
          {(s.terms ?? []).map((t, k) => (
            <div key={k} className={`term-card ${rv(k)}`}>
              <div className="term-word"><Rich text={t.term} /></div>
              <div className="term-def"><Rich text={t.meaning} /></div>
            </div>
          ))}
        </div>
      );
      break;

    default: // bullets
      body = (
        <ul className="ly-bullets">
          {(s.points ?? []).map((p, k) => (
            <li key={k} className={rv(k)}><span className="bnum">{k + 1}</span><Rich text={p} /></li>
          ))}
        </ul>
      );
  }

  return (
    <div className={`sl sl-${s.layout}`}>
      {header}
      <div className="sl-body">{body}</div>
      <footer className="sl-foot">
        {s.ask_the_class && s.layout !== "intro" ? (
          <div className="sl-ask"><span>💬</span><Rich text={s.ask_the_class} /></div>
        ) : <span />}
        <span className="sl-meta">{index + 1} / {total}</span>
      </footer>
      <div className="sl-progress"><i style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
    </div>
  );
}

/** A cycle diagram: stages placed around a circle with curved arrows between them. */
function Cycle({ s, shown }: { s: Slide; shown: number }) {
  const steps = s.steps ?? [];
  const n = Math.max(steps.length, 1);
  const R = 37;
  const ang = (k: number) => ((-90 + (360 / n) * k) * Math.PI) / 180;
  const pt = (a: number) => [50 + R * Math.cos(a), 50 + R * Math.sin(a)];
  const gap = Math.min(0.42, (Math.PI / n) * 0.55);
  return (
    <div className="ly-cycle">
      <div className="cycle-ring">
        <svg viewBox="0 0 100 100" className="cycle-svg" aria-hidden>
          <defs>
            <marker id="cyc-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className="cycle-arrowhead" />
            </marker>
          </defs>
          {steps.map((_, k) => {
            const a1 = ang(k) + gap;
            const a2 = ang(k + 1) - gap;
            const [x1, y1] = pt(a1);
            const [x2, y2] = pt(a2);
            return (
              <path key={k} d={`M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2}`} className={`cycle-arc ${(k === n - 1 ? shown >= n : k < shown - 1) ? "" : "off"}`}
                markerEnd="url(#cyc-arrow)" />
            );
          })}
        </svg>
        <div className="cycle-center">{s.icon || "🔄"}</div>
        {steps.map((st, k) => {
          const [x, y] = pt(ang(k));
          return (
            <div key={k} className={`cycle-node rv ${k < shown ? "" : "off"}`} style={{ left: `${x}%`, top: `${y}%` }}>
              <div className="cycle-node-title"><span className="cyc-num">{k + 1}</span><Rich text={st.title} /></div>
              {st.detail && <div className="cycle-node-detail"><Rich text={st.detail} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Timer({ minutes }: { minutes: number }) {
  const total = Math.max(1, Math.min(30, minutes)) * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((x) => (x <= 1 ? (setRunning(false), 0) : x - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className={`act-timer ${left === 0 ? "done" : ""}`}>
      <div className="act-timer-label">{left === 0 ? "Time's up!" : `${minutes} minute activity`}</div>
      <div className="act-timer-time">{mm}:{ss}</div>
      <div className="act-timer-btns" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => setRunning((r) => !r)}>{running ? "Pause" : left === total ? "▶ Start" : "▶ Resume"}</button>
        <button onClick={() => { setRunning(false); setLeft(total); }}>Reset</button>
      </div>
    </div>
  );
}

/* ============================================================================
   Presenter: keyboard/remote, full screen, step-by-step, pen, overview, themes
   ========================================================================== */
const PEN_COLORS = ["#ef4444", "#f59e0b", "#2563eb", "#16a34a", "#111827", "#ffffff"];

export function Presenter({ lesson, meta }: { lesson: any; meta: string }) {
  const slides = useMemo(() => lessonSlides(lesson), [lesson]);
  const total = slides.length;
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const [stepMode, setStepMode] = useState(false);
  const [theme, setTheme] = useState("classic");
  const [fs, setFs] = useState(false);
  const [overview, setOverview] = useState(false);
  const [pen, setPen] = useState<null | { color: string; erase: boolean }>(null);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawings = useRef(new Map<number, string>());

  useEffect(() => {
    setTheme(localStorage.getItem("cp_theme") || "classic");
    setStepMode(localStorage.getItem("cp_step") === "1");
  }, []);

  const s = slides[i];
  const max = revealCount(s);
  const visible = stepMode ? shown : Infinity;

  // ----- pen canvas helpers -----
  const saveDrawing = useCallback(() => {
    const c = canvas.current;
    if (!c || !c.dataset.dirty) return;
    drawings.current.set(i, c.toDataURL());
    delete c.dataset.dirty;
  }, [i]);

  const paintSaved = useCallback((idx: number) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    const url = drawings.current.get(idx);
    if (url) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = url;
    }
  }, []);

  // Going forward starts a slide hidden (step-by-step); going back or jumping shows it whole.
  const goTo = useCallback((k: number, reveal = true) => {
    if (k < 0 || k >= total) return;
    saveDrawing();
    setI(k);
    setShown(reveal ? revealCount(slides[k]) : 0);
  }, [total, saveDrawing, slides]);

  const next = useCallback(() => {
    if (stepMode && shown < max) setShown((x) => x + 1);
    else goTo(i + 1, false);
  }, [stepMode, shown, max, i, goTo]);

  const prev = useCallback(() => {
    if (stepMode && shown > 0) setShown((x) => x - 1);
    else goTo(i - 1);
  }, [stepMode, shown, i, goTo]);

  useEffect(() => paintSaved(i), [i, paintSaved]);

  // Keep the canvas matched to the stage size (and redraw after resizing / full screen).
  useEffect(() => {
    const st = stage.current;
    const c = canvas.current;
    if (!st || !c) return;
    const ro = new ResizeObserver(() => {
      const r = st.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (c.dataset.dirty) { drawings.current.set(i, c.toDataURL()); delete c.dataset.dirty; }
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      paintSaved(i);
    });
    ro.observe(st);
    return () => ro.disconnect();
  }, [i, paintSaved]);

  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(() => setFs((x) => !x));
    else setFs((x) => !x);
  }
  useEffect(() => {
    const onChange = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (["ArrowRight", "PageDown", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); next(); }
      else if (["ArrowLeft", "PageUp", "ArrowUp"].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === "f" || e.key === "F") toggleFs();
      else if (e.key === "o" || e.key === "O") setOverview((x) => !x);
      else if (e.key === "p" || e.key === "P") setPen((x) => (x ? null : { color: PEN_COLORS[0], erase: false }));
      else if (e.key === "Home") goTo(0);
      else if (e.key === "End") goTo(total - 1);
      else if (e.key === "Escape") { setOverview(false); setPen(null); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ----- drawing -----
  const drawing = useRef(false);
  function pos(e: React.PointerEvent) {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
  }
  function down(e: React.PointerEvent) {
    if (!pen) return;
    const c = canvas.current!;
    c.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = c.getContext("2d")!;
    const [x, y] = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = pen.erase ? "destination-out" : "source-over";
    ctx.strokeStyle = pen.color;
    ctx.lineWidth = (pen.erase ? 0.035 : 0.005) * c.width;
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    const [x, y] = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    canvas.current!.dataset.dirty = "1";
  }
  function up() {
    drawing.current = false;
  }
  function clearPen() {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    drawings.current.delete(i);
    delete c.dataset.dirty;
  }

  const setThemeSaved = (t: string) => { setTheme(t); localStorage.setItem("cp_theme", t); };
  const setStepSaved = (v: boolean) => { setStepMode(v); setShown(0); localStorage.setItem("cp_step", v ? "1" : "0"); };

  return (
    <div className="presenter2">
      <div ref={box} className={`pv-box ${fs ? "fs" : ""}`}>
        <div className="pv-stage-wrap">
          <div
            ref={stage}
            className={`stage th-${theme}`}
            onClick={(e) => {
              if (pen || overview) return;
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
              if (e.clientX - r.left < r.width * 0.25) prev(); else next();
            }}
          >
            <div key={i} className="slide-anim">
              <SlideView s={s} index={i} total={total} meta={meta} shown={visible} />
            </div>
            <canvas
              ref={canvas}
              className={`pen-layer ${pen ? "on" : ""}`}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={(e) => e.stopPropagation()}
            />
            {pen && (
              <div className="pen-tools" onClick={(e) => e.stopPropagation()}>
                {PEN_COLORS.map((c) => (
                  <button key={c} className={`pen-color ${!pen.erase && pen.color === c ? "on" : ""}`} style={{ background: c }}
                    onClick={() => setPen({ color: c, erase: false })} aria-label={`Pen colour ${c}`} />
                ))}
                <button className={`pen-btn ${pen.erase ? "on" : ""}`} onClick={() => setPen({ ...pen, erase: !pen.erase })}>Eraser</button>
                <button className="pen-btn" onClick={clearPen}>Clear</button>
                <button className="pen-btn" onClick={() => setPen(null)}>Done</button>
              </div>
            )}
          </div>
        </div>

        <div className="pv-bar">
          <button className="pv-nav" onClick={prev} disabled={i === 0 && shown === 0} aria-label="Back">◀</button>
          <div className="pv-dots">
            {slides.map((_, k) => <span key={k} className={k === i ? "on" : k < i ? "done" : ""} onClick={() => goTo(k)} title={`Slide ${k + 1}`} />)}
          </div>
          <div className="pv-tools">
            <button className={`pv-tool ${stepMode ? "on" : ""}`} onClick={() => setStepSaved(!stepMode)} title="Show points one at a time">
              ☰ Step-by-step
            </button>
            <button className={`pv-tool ${pen ? "on" : ""}`} onClick={() => setPen(pen ? null : { color: PEN_COLORS[0], erase: false })} title="Write on the slide (P)">
              ✏️ Pen
            </button>
            <button className={`pv-tool ${overview ? "on" : ""}`} onClick={() => setOverview(!overview)} title="All slides (O)">▦ Slides</button>
            <select className="pv-theme" value={theme} onChange={(e) => setThemeSaved(e.target.value)} title="Slide theme">
              {THEMES.map((t) => <option key={t.id} value={t.id}>🎨 {t.label}</option>)}
            </select>
            <button className="pv-tool" onClick={toggleFs} title="Full screen (F)">{fs ? "⤢ Exit" : "⛶ Full screen"}</button>
          </div>
          <button className="pv-nav primary" onClick={next} disabled={i === total - 1 && (!stepMode || shown >= max)} aria-label="Next">▶</button>
        </div>

        {overview && (
          <div className="pv-overview" onClick={() => setOverview(false)}>
            <div className="pv-grid" onClick={(e) => e.stopPropagation()}>
              {slides.map((sl, k) => (
                <button key={k} className={`pv-thumb stage th-${theme} ${k === i ? "current" : ""}`} onClick={() => { goTo(k); setOverview(false); }}>
                  <SlideView s={sl} index={k} total={total} meta={meta} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <TeacherNotes s={s} tips={i === 0 ? lesson?.teacher_tips : undefined} />
    </div>
  );
}

function TeacherNotes({ s, tips }: { s: Slide; tips?: string[] }) {
  const items = [
    ["🙋 Board activity", s.board_activity],
    ["🖍️ Draw or show", s.visual_idea],
    ["💬 Ask the class", s.layout === "intro" ? s.ask_the_class : ""],
  ].filter(([, v]) => v);
  if (!items.length && !tips?.length) return null;
  return (
    <div className="pv-notes noprint">
      <div className="pv-notes-title">Teacher notes <span className="muted small">(only you see these, not on the slide)</span></div>
      <div className="pv-notes-grid">
        {items.map(([k, v]) => (
          <div key={k as string} className="pv-note"><b>{k}</b><Rich text={v as string} /></div>
        ))}
        {tips?.length ? (
          <div className="pv-note"><b>💡 Teacher tips</b><ul>{tips.map((t, k) => <li key={k}><Rich text={t} /></li>)}</ul></div>
        ) : null}
      </div>
      <div className="small muted" style={{ marginTop: 8 }}>
        Keys: → / Page Down next · ← back · F full screen · P pen · O all slides. Tap the right of the slide to go forward, the left edge to go back.
      </div>
    </div>
  );
}
