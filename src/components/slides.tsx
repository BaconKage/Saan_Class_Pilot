"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Formula, Rich } from "./rich";
import { Icon } from "./icons";
import { Diagram, Simulation, canDraw, diagramSteps } from "./diagram";
import { resolveSlideIcon } from "@/lib/slide-icons";
import type { DiagramData } from "@/lib/diagrams";
import { slideWords, type SlideWords } from "@/lib/slide-words";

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
  diagram?: DiagramData;
  simulation?: string;
  activity_minutes?: number;
  ask_the_class?: string;
  board_activity?: string;
  visual_idea?: string;
  terms?: { term: string; meaning: string }[]; // the synthesized "words to remember" slide
}

/** Turn a stored lesson (new or older format) into the slides to present. */
export function lessonSlides(c: any, language?: string): Slide[] {
  const raw: Slide[] = (c?.slides ?? []).map((s: any) => ({ ...s, layout: s.layout || "bullets" }));
  const slides = [...raw];
  if (!raw[0] || raw[0].layout !== "intro") {
    slides.unshift({ layout: "intro", icon: "book", heading: c?.title ?? "Lesson", subheading: c?.summary ?? "", points: c?.learning_objectives ?? [] });
  }
  if (c?.key_terms?.length) slides.push({ layout: "terms", icon: "key", heading: slideWords(language).terms, terms: c.key_terms });
  return slides;
}

/** Points the slide itself has no room for. The teacher reads them in the notes instead. */
export function pointsForTeacher(s: Slide): string[] {
  const hidden = s.layout === "cycle" || s.layout === "steps" || (s.layout === "diagram" && canDraw(s.diagram));
  return hidden ? s.points ?? [] : [];
}

/** Rough on-screen length of text: maths counts a little less than its LaTeX source. */
function textLen(s: string | undefined) {
  return (s ?? "").replace(/\$([^$]+)\$/g, (_, m: string) => "x".repeat(Math.ceil(m.length * 0.55))).length;
}
const hasMath = (s: string | undefined) => /\$[^$]+\$/.test(s ?? "");

/** Dense processes read better as a vertical timeline than as squeezed columns. */
function stepsVariant(s: Slide): "row" | "list" {
  const st = s.steps ?? [];
  const longest = Math.max(0, ...st.map((x) => textLen(x.title) + textLen(x.detail)));
  const math = st.some((x) => hasMath(x.detail));
  return st.length <= 4 && longest <= 75 && !(math && st.length >= 4) ? "row" : "list";
}
function cycleVariant(s: Slide): "ring" | "list" {
  const st = s.steps ?? [];
  const longest = Math.max(0, ...st.map((x) => textLen(x.title) + textLen(x.detail)));
  return st.length >= 3 && st.length <= 6 && longest <= 80 ? "ring" : "list";
}

/** How many items a slide reveals one by one in step-by-step mode. */
export function revealCount(s: Slide) {
  switch (s.layout) {
    case "bullets": case "summary": case "activity": case "intro": return s.points?.length ?? 0;
    case "cycle": case "steps": return s.steps?.length ?? 0;
    case "example": return (s.steps?.length ?? 0) + (s.points?.length ? 1 : 0);
    case "compare": return (s.compare?.rows?.length ?? 0) + (s.points?.length ? 1 : 0);
    case "fact": return 1 + (s.points?.length ?? 0);
    case "formula": return s.formula?.terms?.length ? 1 : 0;
    case "terms": return s.terms?.length ?? 0;
    case "diagram": return canDraw(s.diagram) ? diagramSteps(s.diagram) : s.points?.length ?? 0;
    case "simulation": return s.points?.length ?? 0;
    default: return 0;
  }
}

export const THEMES = [
  { id: "classic", label: "Paper" },
  { id: "chalk", label: "Chalkboard" },
  { id: "ocean", label: "Night" },
  { id: "sunny", label: "Warm" },
];

/* ============================================================================
   Auto-fit: scale a slide's content down until nothing spills, overlaps or clips
   ========================================================================== */
function overflowing(fit: HTMLElement) {
  // Tall glyphs (₹, Devanagari marks, KaTeX fractions) always reach a little past their line box,
  // whatever the scale, so vertical overflow is judged on the whole body with a small allowance,
  // and single blocks only for running out sideways (an equation or a long word).
  const tolY = Math.max(1, fit.clientHeight * 0.012);
  if (fit.scrollHeight > fit.clientHeight + tolY || fit.scrollWidth > fit.clientWidth + 1) return true;
  for (const el of fit.querySelectorAll<HTMLElement>("[data-fit]")) {
    if (el.scrollWidth > el.clientWidth + 1) return true;
  }
  // Positioned items (cycle stages) must stay inside and apart. Measured from layout offsets, which
  // ignore transforms, so reveal animations (which scale items) can't hide an overlap.
  const items = [...fit.querySelectorAll<HTMLElement>("[data-fit-in]")];
  if (items.length) {
    const W = fit.clientWidth;
    const H = fit.clientHeight;
    const t = W * 0.004;
    const rs = items.map((e) => {
      let x = 0;
      let y = 0;
      for (let n: HTMLElement | null = e; n && n !== fit; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
      const w = e.offsetWidth;
      const h = e.offsetHeight;
      if (e.dataset.fitIn === "center") { x -= w / 2; y -= h / 2; }
      else if (e.dataset.fitIn === "middle") y -= h / 2;
      return { left: x, top: y, right: x + w, bottom: y + h };
    });
    for (const r of rs) {
      if (r.left < -t || r.right > W + t || r.top < -t || r.bottom > H + t) return true;
    }
    for (let a = 0; a < rs.length; a++)
      for (let b = a + 1; b < rs.length; b++) {
        const x = Math.min(rs[a].right, rs[b].right) - Math.max(rs[a].left, rs[b].left);
        const y = Math.min(rs[a].bottom, rs[b].bottom) - Math.max(rs[a].top, rs[b].top);
        if (x > -t && y > -t) return true;
      }
  }
  return false;
}

function useFit(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fit = ref.current;
    const body = fit?.parentElement;
    if (!fit || !body) return;
    let raf = 0;
    let lastW = -1;
    const run = () => {
      if (!body.clientWidth || !body.clientHeight) return;
      lastW = body.clientWidth;
      const set = (k: number) => fit.style.setProperty("--k", k.toFixed(4));
      set(1);
      if (!overflowing(fit)) return void (fit.dataset.k = "1");
      let lo = 0.4;
      let hi = 1;
      for (let n = 0; n < 8; n++) {
        const mid = (lo + hi) / 2;
        set(mid);
        if (overflowing(fit)) hi = mid;
        else lo = mid;
      }
      set(lo);
      fit.dataset.k = lo.toFixed(2);
    };
    run();
    const ro = new ResizeObserver(() => {
      if (Math.abs(body.clientWidth - lastW) < 1 && body.clientHeight) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(run);
    });
    ro.observe(body);
    const fonts = (document as any).fonts;
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    fonts?.addEventListener?.("loadingdone", again);
    fonts?.ready?.then(again);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); fonts?.removeEventListener?.("loadingdone", again); };
  }, [dep]);
  return ref;
}

/* ============================================================================
   One slide. Sizes are in cqw (1% of the slide width), so it looks the same
   on a laptop, an 86" panel or a thumbnail.
   ========================================================================== */
export function SlideView({
  s, index, total, meta, shown = Infinity, animate = true, live = false, language,
}: { s: Slide; index: number; total: number; meta?: string; shown?: number; animate?: boolean; live?: boolean; language?: string }) {
  const all = shown === Infinity;
  // Each revealable item: hidden until its turn; when everything shows at once, they stagger in.
  const rv = (k: number): { className: string; style?: CSSProperties } =>
    k < shown ? { className: `rv on`, style: all && animate ? ({ "--d": `${120 + k * 70}ms` } as CSSProperties) : undefined } : { className: "rv off" };
  const fitRef = useFit(JSON.stringify(s));
  const icon = resolveSlideIcon(s.icon, s.layout);
  const indic = /[\u0900-\u0dff]/.test(slideWords(language).problem + JSON.stringify(s)); // Indian scripts: no spaced-out small labels
  const titleSize = textLen(s.heading) > 70 ? "xl" : textLen(s.heading) > 46 ? "l" : "";

  const header = s.layout !== "intro" && (
    <header className="sl-head">
      <span className="sl-icon"><Icon name={icon} size="100%" strokeWidth={1.6} /></span>
      <div className="sl-head-text">
        <h2 className={`sl-title ${titleSize}`}><Rich text={s.heading} /></h2>
        {s.subheading && s.layout !== "example" && <p className="sl-sub"><Rich text={s.subheading} /></p>}
      </div>
    </header>
  );

  let body: ReactNode = null;
  switch (s.layout) {
    case "intro": {
      const long = textLen(s.heading) > 60;
      body = (
        <div className="ly ly-intro">
          <div className="intro-main">
            <div className="intro-kicker">{meta}</div>
            <h1 className={`intro-title ${long ? "long" : ""}`}><Rich text={s.heading} /></h1>
            {s.subheading && <p className="intro-hook"><Rich text={s.subheading} /></p>}
            {!!s.points?.length && (
              <ul className="intro-points">
                {s.points.map((p, k) => (
                  <li key={k} {...rv(k)}><Icon name="check" size="1em" strokeWidth={2.2} /><Rich text={p} /></li>
                ))}
              </ul>
            )}
          </div>
          <div className="intro-art" aria-hidden>
            <Icon name={icon} size="100%" strokeWidth={1.1} />
          </div>
        </div>
      );
      break;
    }

    case "cycle":
      body = cycleVariant(s) === "ring" ? <Cycle s={s} rv={rv} /> : <StepList s={s} rv={rv} loop={slideWords(language).repeats} />;
      break;

    case "steps":
      body = stepsVariant(s) === "row" ? (
        <ol className="ly ly-steps">
          {(s.steps ?? []).map((st, k) => (
            <li key={k} {...rv(k)}>
              <div className="step-top"><span className="step-num">{k + 1}</span><span className="step-line" /></div>
              <div className="step-card" data-fit>
                <div className="step-title"><Rich text={st.title} /></div>
                {st.detail && <div className="step-detail"><Rich text={st.detail} /></div>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <StepList s={s} rv={rv} />
      );
      break;

    case "compare": {
      const c = s.compare;
      body = (
        <div className="ly ly-compare">
          <div className="cmp-head left"><Rich text={c?.left_title} /></div>
          <div className="cmp-head right"><Rich text={c?.right_title} /></div>
          {(c?.rows ?? []).map((r, k) => {
            const p = rv(k);
            return (
              <div key={k} className={`cmp-row ${p.className}`} style={p.style}>
                <div className="cmp-cell left" data-fit><Rich text={r.left} /></div>
                <div className="cmp-cell right" data-fit><Rich text={r.right} /></div>
              </div>
            );
          })}
          {!!s.points?.length && (
            <div className={`cmp-note ${rv(c?.rows?.length ?? 0).className}`} style={rv(c?.rows?.length ?? 0).style}>
              {s.points.map((p, k) => <p key={k}><Rich text={p} /></p>)}
            </div>
          )}
        </div>
      );
      break;
    }

    case "formula": {
      const f = s.formula;
      body = (
        <div className="ly ly-formula">
          <div className="formula-card" data-fit>
            {f?.latex ? <Formula latex={f.latex} className="formula-main" /> : null}
            {f?.caption && <div className="formula-caption"><Rich text={f.caption} /></div>}
          </div>
          {!!f?.terms?.length && (
            <dl className={`formula-terms ${rv(0).className}`} style={rv(0).style}>
              {f.terms.map((t, k) => (
                <div key={k} className="term" data-fit>
                  <dt><Formula latex={t.symbol} className="term-sym" /></dt>
                  <dd><Rich text={t.meaning} /></dd>
                </div>
              ))}
            </dl>
          )}
          {!!s.points?.length && (
            <ul className="formula-notes">{s.points.map((p, k) => <li key={k}><Rich text={p} /></li>)}</ul>
          )}
        </div>
      );
      break;
    }

    case "fact":
      body = (
        <div className="ly ly-fact">
          <div {...rv(0)}>
            <div className="fact-value" data-fit><Rich text={s.fact?.value} /></div>
            <div className="fact-label"><Rich text={s.fact?.label} /></div>
          </div>
          {!!s.points?.length && (
            <div className="fact-points">
              {s.points.map((p, k) => <p key={k} {...rv(k + 1)}><Rich text={p} /></p>)}
            </div>
          )}
        </div>
      );
      break;

    case "example":
      body = (
        <div className={`ly ly-example ${textLen(s.subheading) > 150 ? "stacked" : ""}`}>
          <div className="ex-problem" data-fit>
            <div className="ex-label">{slideWords(language).problem}</div>
            <Rich text={s.subheading} as="div" />
          </div>
          <ol className="ex-solution">
            {(s.steps ?? []).map((st, k) => (
              <li key={k} {...rv(k)}>
                <span className="ex-num">{k + 1}</span>
                <div className="ex-step" data-fit>
                  <div className="ex-step-title"><Rich text={st.title} /></div>
                  <div className="ex-step-detail"><Rich text={st.detail} /></div>
                </div>
              </li>
            ))}
            {!!s.points?.length && (
              <li className={`ex-answer ${rv(s.steps?.length ?? 0).className}`} style={rv(s.steps?.length ?? 0).style}>
                <span className="ex-check"><Icon name="check" size="100%" strokeWidth={2.4} /></span>
                <div data-fit><Rich text={s.points[0]} /></div>
              </li>
            )}
          </ol>
        </div>
      );
      break;

    case "activity":
      body = (
        <div className="ly ly-activity">
          <ol className="act-list">
            {(s.points ?? []).map((p, k) => (
              <li key={k} {...rv(k)}><span className="act-num">{k + 1}</span><div data-fit><Rich text={p} /></div></li>
            ))}
          </ol>
          <Timer minutes={s.activity_minutes || 3} w={slideWords(language)} />
        </div>
      );
      break;

    case "summary":
      body = (
        <ul className={`ly ly-summary ${(s.points?.length ?? 0) > 4 ? "two" : ""}`}>
          {(s.points ?? []).map((p, k) => (
            <li key={k} {...rv(k)}>
              <span className="tick"><Icon name="check" size="100%" strokeWidth={2.4} /></span>
              <div data-fit><Rich text={p} /></div>
            </li>
          ))}
        </ul>
      );
      break;

    case "terms":
      body = (
        <dl className="ly ly-terms">
          {(s.terms ?? []).map((t, k) => (
            <div key={k} className={`term-card ${rv(k).className}`} style={rv(k).style} data-fit>
              <dt><Rich text={t.term} /></dt>
              <dd><Rich text={t.meaning} /></dd>
            </div>
          ))}
        </dl>
      );
      break;

    case "simulation":
      body = <Simulation id={s.simulation ?? ""} points={s.points ?? []} rv={rv} live={live} language={language} />;
      break;

    default: // bullets, or a diagram that has nothing to draw
      body = s.layout === "diagram" && canDraw(s.diagram) ? <Diagram d={s.diagram!} rv={rv} /> : (
        <ol className="ly ly-bullets">
          {(s.points ?? []).map((p, k) => (
            <li key={k} {...rv(k)}>
              <span className="bnum">{String(k + 1).padStart(2, "0")}</span>
              <div data-fit><Rich text={p} /></div>
            </li>
          ))}
        </ol>
      );
  }

  return (
    <div className={`sl sl-${s.layout} ${animate ? "" : "still"} ${indic ? "indic" : ""}`}>
      {header}
      <div className="sl-body">
        <div className="sl-fit" ref={fitRef}>{body}</div>
      </div>
      <footer className="sl-foot">
        {s.ask_the_class && s.layout !== "intro" ? (
          <div className="sl-ask"><Icon name="chat" size="1.25em" /><Rich text={s.ask_the_class} /></div>
        ) : <span />}
        <span className="sl-meta">
          {meta && s.layout !== "intro" && <span className="sl-meta-label">{meta}</span>}
          <span className="sl-count">{index + 1}<i>/</i>{total}</span>
        </span>
      </footer>
      <div className="sl-progress"><i style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
    </div>
  );
}

type Rv = (k: number) => { className: string; style?: CSSProperties };

/** Vertical timeline for processes with long or formula-heavy steps. */
function StepList({ s, rv, loop }: { s: Slide; rv: Rv; loop?: string }) {
  const st = s.steps ?? [];
  return (
    <ol className={`ly ly-timeline ${st.length > 5 ? "two" : ""}`}>
      {st.map((x, k) => (
        <li key={k} {...rv(k)}>
          <span className="tl-num">{k + 1}</span>
          <div className="tl-step" data-fit>
            <div className="tl-title"><Rich text={x.title} /></div>
            {x.detail && <div className="tl-detail"><Rich text={x.detail} /></div>}
          </div>
        </li>
      ))}
      {loop && (
        <li className="tl-loop"><Icon name="cycle" size="1.2em" />{loop}</li>
      )}
    </ol>
  );
}

/** Cycle diagram: stages on an ellipse, with arrows along the track between them. */
function Cycle({ s, rv }: { s: Slide; rv: Rv }) {
  const steps = s.steps ?? [];
  const n = steps.length;
  const W = 240, H = 100, cx = 120, cy = 50, RX = 92, RY = 33;
  const ang = (k: number) => ((-90 + (360 / n) * k) * Math.PI) / 180;
  const pt = (a: number) => [cx + RX * Math.cos(a), cy + RY * Math.sin(a)];
  const gap = (Math.PI / n) * 0.62;
  const id = useId().replace(/:/g, "");
  const boxRef = useRef<HTMLDivElement>(null);
  // Arrows run along the ellipse between stages. Their ends are trimmed to the edges of the stage
  // cards (measured after layout), so an arrowhead is never hidden under a card.
  const [arcs, setArcs] = useState<string[]>(() =>
    steps.map((_, k) => {
      const [x1, y1] = pt(ang(k) + gap);
      const [x2, y2] = pt(ang(k + 1) - gap);
      return `M${x1},${y1} A${RX},${RY} 0 0 1 ${x2},${y2}`;
    }),
  );
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const bw = box.offsetWidth;
      const bh = box.offsetHeight;
      if (!bw || !bh) return;
      const pad = 3.2;
      const rects = [...box.querySelectorAll<HTMLElement>(".cycle-node")].map((el) => ({
        x: (el.offsetLeft / bw) * W, y: (el.offsetTop / bh) * H,
        hw: (el.offsetWidth / 2 / bw) * W + pad, hh: (el.offsetHeight / 2 / bh) * H + pad,
      }));
      const inside = (r: (typeof rects)[number] | undefined, [x, y]: number[]) => !!r && Math.abs(x - r.x) < r.hw && Math.abs(y - r.y) < r.hh;
      const next = steps.map((_, k) => {
        const a1 = ang(k);
        const a2 = ang(k + 1);
        const N = 240;
        let s = -1;
        let e = -1;
        for (let i = 0; i <= N; i++) {
          const p = pt(a1 + ((a2 - a1) * i) / N);
          if (inside(rects[k], p) || inside(rects[(k + 1) % n], p)) continue;
          if (s < 0) s = i;
          e = i;
        }
        if (s < 0 || e - s < 6) return "";
        const [x1, y1] = pt(a1 + ((a2 - a1) * s) / N);
        const [x2, y2] = pt(a1 + ((a2 - a1) * e) / N);
        return `M${x1.toFixed(2)},${y1.toFixed(2)} A${RX},${RY} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
      });
      setArcs((cur) => (cur.join() === next.join() ? cur : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return (
    <div className="ly ly-cycle">
      <div className={`cycle-box n${n}`} ref={boxRef}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="cycle-svg" aria-hidden>
          <defs>
            <marker id={`cyc-head-${id}`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M1 1.5 7 5l-6 3.5" fill="none" className="cycle-head" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>
          <ellipse cx={cx} cy={cy} rx={RX} ry={RY} className="cycle-track" />
          {arcs.map((d, k) => d && <path key={k} d={d} className="cycle-arc" markerEnd={`url(#cyc-head-${id})`} />)}
        </svg>
        <div className="cycle-center"><Icon name={resolveSlideIcon(s.icon, "cycle")} size="100%" strokeWidth={1.4} /></div>
        {steps.map((st, k) => {
          const [x, y] = pt(ang(k));
          const p = rv(k);
          return (
            <div key={k} className={`cycle-node ${p.className}`} style={{ ...p.style, left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }} data-fit-in="center" data-fit>
              <div className="cycle-node-title"><span className="cyc-num">{k + 1}</span><Rich text={st.title} /></div>
              {st.detail && <div className="cycle-node-detail"><Rich text={st.detail} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Timer({ minutes, w }: { minutes: number; w: SlideWords }) {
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
  const C = 2 * Math.PI * 45;
  return (
    <div className={`act-timer ${left === 0 ? "done" : ""} ${running ? "running" : ""}`} onClick={(e) => e.stopPropagation()}>
      <div className="act-ring">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="45" className="ring-bg" />
          <circle cx="50" cy="50" r="45" className="ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - left / total)} />
        </svg>
        <div className="act-time">{mm}:{ss}</div>
      </div>
      <div className="act-label">{left === 0 ? w.timeUp : w.activity(minutes)}</div>
      <div className="act-btns">
        <button onClick={() => setRunning((r) => !r)} aria-label={running ? "Pause timer" : "Start timer"}>
          <Icon name={running ? "pause" : "play"} size="1em" />{running ? w.pause : left === total ? w.start : w.resume}
        </button>
        <button onClick={() => { setRunning(false); setLeft(total); }} aria-label="Reset timer"><Icon name="reset" size="1em" /></button>
      </div>
    </div>
  );
}

/* ============================================================================
   Presenter: remote/keyboard, full screen, step-by-step, pen, overview, themes
   ========================================================================== */
const PEN_COLORS = ["#E5484D", "#F5A524", "#3E63DD", "#30A46C", "#1C2024", "#FFFFFF"];

export function Presenter({ lesson, meta, language }: { lesson: any; meta: string; language?: string }) {
  const slides = useMemo(() => lessonSlides(lesson, language), [lesson, language]);
  const total = slides.length;
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [shown, setShown] = useState(0);
  const [stepMode, setStepMode] = useState(false);
  const [theme, setTheme] = useState("classic");
  const [fs, setFs] = useState(false);
  const [idle, setIdle] = useState(false);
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

  // ----- pen canvas -----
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
    setDir(reveal ? "prev" : "next");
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

  // ----- full screen, with controls that fade away while presenting -----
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
    if (!fs) return setIdle(false);
    let t: ReturnType<typeof setTimeout>;
    const wake = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 2600); };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    return () => { clearTimeout(t); window.removeEventListener("pointermove", wake); window.removeEventListener("keydown", wake); };
  }, [fs]);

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
  function up() { drawing.current = false; }
  function clearPen() {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    drawings.current.delete(i);
    delete c.dataset.dirty;
  }

  const setThemeSaved = (t: string) => { setTheme(t); localStorage.setItem("cp_theme", t); };
  const setStepSaved = (v: boolean) => { setStepMode(v); setShown(0); localStorage.setItem("cp_step", v ? "1" : "0"); };
  const atStart = i === 0 && (!stepMode || shown === 0);
  const atEnd = i === total - 1 && (!stepMode || shown >= max);

  return (
    <div className="presenter2">
      <div ref={box} className={`pv-box ${fs ? "fs" : ""} ${fs && idle && !pen && !overview ? "idle" : ""}`}>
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
            <div key={i} className={`slide-anim ${dir}`}>
              <SlideView s={s} index={i} total={total} meta={meta} shown={visible} live language={language} />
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
                <span className="pen-sep" />
                <button className={`pen-btn ${pen.erase ? "on" : ""}`} onClick={() => setPen({ ...pen, erase: !pen.erase })} title="Eraser">
                  <Icon name="eraser" size={18} />
                </button>
                <button className="pen-btn" onClick={clearPen} title="Clear this slide"><Icon name="trash" size={18} /></button>
                <button className="pen-btn done" onClick={() => setPen(null)}>Done</button>
              </div>
            )}
          </div>
        </div>

        <div className="pv-bar">
          <div className="pv-nav-group">
            <button className="pv-nav" onClick={prev} disabled={atStart} aria-label="Previous"><Icon name="arrow-left" size={20} /></button>
            <button className="pv-nav primary" onClick={next} disabled={atEnd} aria-label="Next"><Icon name="arrow-right" size={20} /></button>
          </div>
          <div className="pv-progress" aria-label={`Slide ${i + 1} of ${total}`}>
            {slides.map((_, k) => (
              <button key={k} className={k === i ? "on" : k < i ? "done" : ""} onClick={() => goTo(k)} aria-label={`Slide ${k + 1}`} />
            ))}
          </div>
          <div className="pv-tools">
            <button className={`pv-tool ${stepMode ? "on" : ""}`} onClick={() => setStepSaved(!stepMode)} title="Show points one at a time">
              <Icon name="reveal" size={18} /><span>Step by step</span>
            </button>
            <button className={`pv-tool ${pen ? "on" : ""}`} onClick={() => setPen(pen ? null : { color: PEN_COLORS[0], erase: false })} title="Write on the slide (P)">
              <Icon name="marker" size={18} /><span>Pen</span>
            </button>
            <button className={`pv-tool ${overview ? "on" : ""}`} onClick={() => setOverview(!overview)} title="All slides (O)">
              <Icon name="grid" size={18} /><span>Slides</span>
            </button>
            <label className="pv-tool pv-theme" title="Slide theme">
              <Icon name="contrast" size={18} />
              <select value={theme} onChange={(e) => setThemeSaved(e.target.value)} aria-label="Slide theme">
                {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </label>
            <button className="pv-tool" onClick={toggleFs} title="Full screen (F)">
              <Icon name={fs ? "shrink" : "expand"} size={18} /><span>{fs ? "Exit" : "Present"}</span>
            </button>
          </div>
        </div>

        {overview && (
          <div className="pv-overview" onClick={() => setOverview(false)}>
            <div className="pv-overview-head" onClick={(e) => e.stopPropagation()}>
              <span>All slides</span>
              <button className="pv-tool" onClick={() => setOverview(false)}><Icon name="x" size={18} /><span>Close</span></button>
            </div>
            <div className="pv-grid" onClick={(e) => e.stopPropagation()}>
              {slides.map((sl, k) => (
                <button key={k} className={`pv-thumb stage th-${theme} ${k === i ? "current" : ""}`} onClick={() => { goTo(k); setOverview(false); }}>
                  <SlideView s={sl} index={k} total={total} meta={meta} animate={false} />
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
  const items: [string, string, string | undefined][] = [
    ["hand", "Board activity", s.board_activity],
    ["marker", "Draw or show", s.visual_idea],
    ["chat", "Ask the class", s.layout === "intro" ? s.ask_the_class : ""],
  ];
  const shown = items.filter(([, , v]) => v);
  const say = pointsForTeacher(s);
  if (!shown.length && !tips?.length && !say.length) return null;
  return (
    <section className="pv-notes noprint">
      <header className="pv-notes-head">
        <span>Teacher notes</span>
        <span className="muted small">Only on your screen, never on the slide</span>
      </header>
      <div className="pv-notes-grid">
        {say.length > 0 && (
          <div className="pv-note">
            <span className="pv-note-label"><Icon name="book" size={16} />Explain</span>
            <ul>{say.map((p, k) => <li key={k}><Rich text={p} /></li>)}</ul>
          </div>
        )}
        {shown.map(([icon, label, v]) => (
          <div key={label} className="pv-note">
            <span className="pv-note-label"><Icon name={icon} size={16} />{label}</span>
            <Rich text={v} />
          </div>
        ))}
        {tips?.length ? (
          <div className="pv-note">
            <span className="pv-note-label"><Icon name="bulb" size={16} />Teacher tips</span>
            <ul>{tips.map((t, k) => <li key={k}><Rich text={t} /></li>)}</ul>
          </div>
        ) : null}
      </div>
      <p className="pv-keys">
        <kbd>→</kbd> next <kbd>←</kbd> back <kbd>F</kbd> present <kbd>P</kbd> pen <kbd>O</kbd> all slides · tap the right of the slide to go on, the left edge to go back
      </p>
    </section>
  );
}
