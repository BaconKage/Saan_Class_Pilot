"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ART } from "./diagram-art";
import { Icon } from "./icons";
import { Rich } from "./rich";
import { DATA_DIAGRAMS, LIBRARY, diagramLabels, type DiagramData } from "@/lib/diagrams";
import { compile, fmtNum, niceStep } from "@/lib/graph";
import { SIMS, SIM_CREDIT, simUrl } from "@/lib/sims";
import { slideWords } from "@/lib/slide-words";

type Rv = (k: number) => { className: string; style?: CSSProperties };

/** Mid-tones that stay readable on light and dark slides. Order matters: neighbours differ in lightness too. */
const SERIES = ["#2f8f83", "#e08a3c", "#5c7fc9", "#c9566b", "#8f6bc0", "#7a9a3a"];

/** How many parts a diagram reveals one by one in step-by-step mode. */
export function diagramSteps(d: DiagramData | undefined): number {
  if (!d) return 0;
  if (LIBRARY[d.name]) return diagramLabels(d).length;
  if (d.name === "graph") return d.curves?.length ?? 0;
  if (d.name === "tree") return Math.max(0, (d.items ?? []).filter((x) => x.group === d.items?.[0]?.label).length);
  if (d.name === "venn") return ["left", "both", "right"].filter((g) => d.items?.some((x) => x.group === g)).length;
  return d.items?.length ?? 0;
}

/** Whether there is something to draw (otherwise the slide falls back to its points). */
export function canDraw(d: DiagramData | undefined): boolean {
  if (!d) return false;
  if (LIBRARY[d.name]) return true;
  if (!DATA_DIAGRAMS[d.name]) return false;
  if (d.name === "graph") return (d.curves ?? []).some((c) => compile(c.expression)) || !!d.items?.length;
  if (d.name === "number-line") return (d.x_range?.length ?? 0) >= 2 || !!d.items?.length;
  return !!d.items?.length;
}

export function Diagram({ d, rv }: { d: DiagramData; rv: Rv }) {
  if (LIBRARY[d.name]) return <Labelled d={d} rv={rv} />;
  switch (d.name) {
    case "graph": return <Graph d={d} rv={rv} />;
    case "bar-chart": return <Bars d={d} rv={rv} />;
    case "pie-chart": return <Pie d={d} rv={rv} />;
    case "number-line": return <NumberLine d={d} rv={rv} />;
    case "fractions": return <Fractions d={d} rv={rv} />;
    case "pyramid": return <Pyramid d={d} rv={rv} />;
    case "tree": return <Tree d={d} rv={rv} />;
    case "venn": return <Venn d={d} rv={rv} />;
    default: return null;
  }
}

/* ============================================================================
   Library picture with labels down both sides
   ========================================================================== */
const ART_W = 240, ART_H = 160;
const COL = 20; // width of each label column, % of the figure

interface Placed { part: string; text: string; side: "l" | "r"; ax: number; ay: number; y: number; k: number }

function place(d: DiagramData): Placed[] {
  const def = LIBRARY[d.name];
  const all: Placed[] = diagramLabels(d).map((l, k) => {
    const [, ax, ay, side] = def.parts[l.part];
    return { part: l.part, text: l.text, side: side ?? (ax < ART_W / 2 ? "l" : "r"), ax, ay, y: (ay / ART_H) * 100, k };
  });
  for (const side of ["l", "r"] as const) {
    const col = all.filter((p) => p.side === side).sort((a, b) => a.ay - b.ay || a.ax - b.ax);
    const n = col.length;
    if (!n) continue;
    // Spread the labels: as near their part as possible, never closer than an even share of the height.
    const gap = Math.min(100 / n, 21);
    const lo = gap / 2, hi = 100 - gap / 2;
    col.forEach((p, i) => (p.y = Math.max(p.y, lo, i ? col[i - 1].y + gap : 0)));
    for (let i = n - 1; i >= 0; i--) col[i].y = Math.min(col[i].y, i === n - 1 ? hi : col[i + 1].y - gap);
    // Swap labels whose lines would cross.
    const x0 = side === "l" ? -30 : ART_W + 30;
    const cross = (a: Placed, b: Placed) => {
      const f = (p: Placed, q: { x: number; y: number }) => (p.ax - x0) * (q.y - (p.y / 100) * ART_H) - (p.ay - (p.y / 100) * ART_H) * (q.x - x0);
      const A = { x: b.ax, y: b.ay }, B = { x: x0, y: (b.y / 100) * ART_H }, C = { x: a.ax, y: a.ay }, D = { x: x0, y: (a.y / 100) * ART_H };
      return f(a, A) * f(a, B) < 0 && f(b, C) * f(b, D) < 0;
    };
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (cross(col[i], col[j])) { [col[i].y, col[j].y] = [col[j].y, col[i].y]; moved = true; }
      }
      if (!moved) break;
    }
  }
  return all;
}

function Labelled({ d, rv }: { d: DiagramData; rv: Rv }) {
  const labels = useMemo(() => place(d), [d]);
  const box = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(2.36); // figure width / height, for the leader lines only
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => { if (el.offsetWidth && el.offsetHeight) setRatio(Number((el.offsetWidth / el.offsetHeight).toFixed(3))); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // The picture is centred between the columns and scaled to fit; map its points onto the whole figure.
  const midW = (ratio * (100 - 2 * COL)) / 100 - 0.03 * ratio;
  const h = Math.min(1, midW / (ART_W / ART_H));
  const w = h * (ART_W / ART_H);
  const W = ratio * 100;
  const px = (x: number) => W / 2 + ((x / ART_W) - 0.5) * w * 100;
  const py = (y: number) => 50 + ((y / ART_H) - 0.5) * h * 100;
  const edge = (COL / 100) * W;
  return (
    <div className="ly ly-diagram">
      <div className="dg-box" ref={box}>
        <svg viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" className="dg-svg" aria-hidden>
          <g transform={`translate(${px(0)} ${py(0)}) scale(${(w * 100) / ART_W})`} className="dg-art">{ART[d.name]}</g>
          {labels.map((p) => {
            const x0 = p.side === "l" ? edge + 1.2 : W - edge - 1.2;
            const x1 = p.side === "l" ? x0 + 3.5 : x0 - 3.5;
            const path = `M${x0},${p.y} L${x1},${p.y} L${px(p.ax)},${py(p.ay)}`;
            const r = rv(p.k);
            return (
              <g key={p.part} className={`dg-line ${r.className}`} style={r.style}>
                <path d={path} className="dg-halo" /><path d={path} className="dg-lead" />
                <circle cx={px(p.ax)} cy={py(p.ay)} r={0.95} className="dg-dot" />
              </g>
            );
          })}
        </svg>
        {labels.map((p) => {
          const r = rv(p.k);
          return (
            <div key={p.part} className={`dg-label ${p.side} ${r.className}`} style={{ ...r.style, top: `${p.y}%`, width: `${COL}%` }} data-fit-in="middle" data-fit>
              <Rich text={p.text} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   Diagrams drawn from numbers or words
   ========================================================================== */
const two = (r: number[] | undefined, a: number, b: number): [number, number] => {
  const lo = Number(r?.[0]), hi = Number(r?.[1]);
  return Number.isFinite(lo) && Number.isFinite(hi) && hi > lo ? [lo, hi] : [a, b];
};

function Graph({ d, rv }: { d: DiagramData; rv: Rv }) {
  const W = 330, H = 140, L = 20, R = 6, T = 7, B = 15;
  const [x0, x1] = two(d.x_range, -5, 5);
  const fns = (d.curves ?? []).slice(0, 3).map((c) => ({ ...c, f: compile(c.expression) })).filter((c) => c.f);
  const pts = (d.items ?? []).map((p) => ({ label: p.label, x: Number(p.value), y: Number(p.group) })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const N = 400;
  let [y0, y1] = two(d.y_range, NaN, NaN);
  if (!Number.isFinite(y0)) {
    const ys: number[] = pts.map((p) => p.y);
    fns.forEach((c) => { for (let i = 0; i <= 60; i++) { const y = c.f!(x0 + ((x1 - x0) * i) / 60); if (Number.isFinite(y)) ys.push(y); } });
    ys.sort((a, b) => a - b);
    const lo = Math.min(0, ys[Math.floor(ys.length * 0.04)] ?? -5), hi = Math.max(0, ys[Math.ceil(ys.length * 0.96) - 1] ?? 5);
    const pad = (hi - lo || 2) * 0.1;
    [y0, y1] = [lo < 0 ? lo - pad : 0, hi + pad];
  }
  const X = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const Y = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B);
  const ticks = (a: number, b: number, n: number) => {
    const s = niceStep(b - a, n);
    const out: number[] = [];
    for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) out.push(Number(v.toFixed(8)));
    return out;
  };
  const ax = Y(Math.min(Math.max(0, y0), y1)), ay = X(Math.min(Math.max(0, x0), x1));
  const line = (f: (x: number) => number) => {
    let path = "";
    let pen = false;
    const span = y1 - y0;
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      const y = f(x);
      if (!Number.isFinite(y) || y > y1 + span || y < y0 - span) { pen = false; continue; }
      path += `${pen ? "L" : "M"}${X(x).toFixed(2)},${Y(y).toFixed(2)}`;
      pen = true;
    }
    return path;
  };
  const [tx, ty] = d.titles ?? [];
  const clip = `g-${Math.abs(hash(JSON.stringify(d)))}`;
  return (
    <div className="ly ly-diagram dg-chart">
      {fns.length > 0 && (
        <div className="dg-legend">
          {fns.map((c, k) => <span key={k} {...rv(k)}><i style={{ background: SERIES[k] }} /><Rich text={c.label || c.expression} /></span>)}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="dg-graph" role="img" aria-label={fns.map((c) => plain(c.label || c.expression)).join(", ")}>
        <defs><clipPath id={clip}><rect x={L} y={T} width={W - L - R} height={H - T - B} /></clipPath></defs>
        {ticks(x0, x1, 10).map((v) => <g key={`x${v}`}><path d={`M${X(v)},${T}V${H - B}`} className="grid" />{v !== 0 && <text x={X(v)} y={Math.min(ax + 7.4, H - 4)} textAnchor="middle">{fmtNum(v)}</text>}</g>)}
        {ticks(y0, y1, 6).map((v) => <g key={`y${v}`}><path d={`M${L},${Y(v)}H${W - R}`} className="grid" />{v !== 0 && <text x={Math.max(ay - 2.4, 14)} y={Y(v) + 2.2} textAnchor="end">{fmtNum(v)}</text>}</g>)}
        <path d={`M${L},${ax}H${W - R}M${ay},${H - B}V${T}`} className="axis" />
        <path d={`M${W - R - 3},${ax - 2}l3,2l-3,2M${ay - 2},${T + 3}l2,-3l2,3`} className="axis" />
        {x0 <= 0 && x1 >= 0 && y0 <= 0 && y1 >= 0 && <text x={ay - 2.4} y={ax + 7} textAnchor="end">0</text>}
        <g clipPath={`url(#${clip})`}>
          {fns.map((c, k) => <path key={k} d={line(c.f!)} className={`curve ${rv(k).className}`} style={{ ...rv(k).style, stroke: SERIES[k] }} />)}
        </g>
        {pts.map((p, k) => {
          const right = X(p.x) < W - 60;
          return <g key={k}><circle cx={X(p.x)} cy={Y(p.y)} r={2.4} className="mark" /><text x={X(p.x) + (right ? 4 : -4)} y={Y(p.y) - 3.6} textAnchor={right ? "start" : "end"} className="mark-t">{plain(p.label)}</text></g>;
        })}
        {tx && <text x={W - R} y={Math.max(ax - 3.4, 8)} textAnchor="end" className="title">{plain(tx)}</text>}
        {ty && <text x={ay + 4} y={T + 4} className="title">{plain(ty)}</text>}
      </svg>
    </div>
  );
}

const plain = (s: string) => s.replace(/\$/g, "").replace(/\\(text|mathrm)\{([^}]*)\}/g, "$2").replace(/\^\{?2\}?/g, "²").replace(/\^\{?3\}?/g, "³").replace(/[{}]/g, "").replace(/\\times/g, "×").replace(/\\pi/g, "π").replace(/\\theta/g, "θ").replace(/\\/g, "");
function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
const nf = (v: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(v);

function Bars({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = (d.items ?? []).slice(0, 8);
  const max = Math.max(1e-9, ...items.map((x) => Number(x.value) || 0));
  return (
    <div className="ly ly-diagram dg-bars">
      {d.titles?.[0] && <p className="dg-axis"><Rich text={d.titles[0]} /></p>}
      <div className="dbars">
        {items.map((x, k) => {
          const r = rv(k);
          return (
            <div key={k} className={`dbar ${r.className}`} style={r.style}>
              <span className="dbar-label" data-fit><Rich text={x.label} /></span>
              <span className="dbar-track"><i style={{ width: `${Math.max(0.6, (Math.max(0, Number(x.value) || 0) / max) * 100)}%` }} /><b>{nf(Number(x.value) || 0)}</b></span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Pie({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = (d.items ?? []).slice(0, 6).map((x) => ({ ...x, v: Math.max(0, Number(x.value) || 0) }));
  const total = items.reduce((a, b) => a + b.v, 0) || 1;
  let at = -Math.PI / 2;
  return (
    <div className="ly ly-diagram dg-pie">
      <svg viewBox="-52 -52 104 104" aria-hidden>
        {items.map((x, k) => {
          const a = at, b = at + (x.v / total) * Math.PI * 2;
          at = b;
          const p = (t: number) => `${(50 * Math.cos(t)).toFixed(3)},${(50 * Math.sin(t)).toFixed(3)}`;
          const path = x.v / total > 0.9999 ? "M0,-50A50,50 0 1 1 -0.01,-50Z" : `M0,0L${p(a)}A50,50 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}Z`;
          return <path key={k} d={path} fill={SERIES[k]} className={`slice ${rv(k).className}`} style={rv(k).style} />;
        })}
      </svg>
      <ul>
        {items.map((x, k) => (
          <li key={k} {...rv(k)}>
            <i style={{ background: SERIES[k] }} /><span data-fit><Rich text={x.label} /></span>
            <b>{Math.abs(total - 100) < 0.51 ? nf(x.v) : nf(Math.round((x.v / total) * 1000) / 10)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NumberLine({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = (d.items ?? []).slice(0, 6);
  const vs = items.map((x) => Number(x.value)).filter(Number.isFinite);
  const [a, b] = two(d.x_range, Math.floor(Math.min(0, ...vs)) - 1, Math.ceil(Math.max(0, ...vs)) + 1);
  const W = 330, H = 88, L = 16, y = 50;
  const X = (v: number) => L + ((v - a) / (b - a)) * (W - 2 * L);
  const s = b - a <= 21 ? (b - a <= 2 ? niceStep(b - a, 10) : 1) : niceStep(b - a, 12);
  const ticks: number[] = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) ticks.push(Number(v.toFixed(8)));
  // Marks that sit close together alternate: above the line, below it, then higher up.
  const rows: number[] = [];
  const placed = [...items].sort((p, q) => Number(p.value) - Number(q.value)).map((x) => {
    const v = Number(x.value) || 0;
    let row = 0;
    while (rows[row] !== undefined && X(v) - rows[row] < 46) row++;
    rows[row] = X(v);
    return { ...x, v, row: Math.min(row, 2) };
  });
  return (
    <div className="ly ly-diagram dg-chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="dg-graph numline" role="img" aria-label="Number line">
        <path d={`M5,${y}H${W - 5}M9,${y - 3}l-4,3l4,3M${W - 9},${y - 3}l4,3l-4,3`} className="axis" />
        {ticks.map((v) => <g key={v}><path d={`M${X(v)},${y - (v === 0 ? 5 : 3.4)}v${v === 0 ? 10 : 6.8}`} className="axis" /><text x={X(v)} y={y + 13} textAnchor="middle">{fmtNum(v)}</text></g>)}
        {placed.map((p, k) => (
          <g key={k} className={rv(k).className} style={rv(k).style}>
            <path d={p.row === 1 ? `M${X(p.v)},${y + 16}v5` : `M${X(p.v)},${y - 3}V${p.row ? 17 : 31}`} style={{ stroke: SERIES[k % 6] }} className="nl-stem" />
            <circle cx={X(p.v)} cy={y} r={3.2} style={{ fill: SERIES[k % 6] }} />
            <text x={X(p.v)} y={p.row === 1 ? y + 29 : p.row ? 14 : 28} textAnchor="middle" className="mark-t">{plain(p.label)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function Fractions({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = (d.items ?? []).slice(0, 4).map((x) => {
    const m = /(\d+)\s*\/\s*(\d+)/.exec(x.label.replace(/\\d?frac\{(\d+)\}\{(\d+)\}/, "$1/$2"));
    return { label: x.label, n: m ? Number(m[1]) : 0, d: m ? Math.min(24, Math.max(1, Number(m[2]))) : 0 };
  }).filter((x) => x.d);
  return (
    <div className="ly ly-diagram dg-frac">
      {items.map((x, k) => {
        const wholes = Math.max(1, Math.min(3, Math.ceil(x.n / x.d)));
        const r = rv(k);
        return (
          <div key={k} className={`frac ${r.className}`} style={r.style}>
            <span className="frac-n"><Rich text={`$\\dfrac{${x.n}}{${x.d}}$`} /></span>
            <span className="frac-bars">
              {Array.from({ length: wholes }, (_, w) => (
                <span key={w} className="frac-bar">{Array.from({ length: x.d }, (_, j) => <i key={j} className={w * x.d + j < x.n ? "on" : ""} style={w * x.d + j < x.n ? { background: SERIES[k % 6] } : undefined} />)}</span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Pyramid({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = (d.items ?? []).slice(0, 6);
  const n = items.length;
  return (
    <div className="ly ly-diagram dg-pyr">
      <div className="pyr">
        <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden>
          {items.map((_, k) => {
            const a = (k / n) * 100, b = ((k + 1) / n) * 100 - 1.2;
            const hw = (y: number) => (y / 100) * 78;
            const r = rv(k);
            return <path key={k} d={`M${80 - hw(a)},${a}L${80 + hw(a)},${a}L${80 + hw(b)},${b}L${80 - hw(b)},${b}Z`} fill={SERIES[k]} className={r.className} style={r.style} />;
          })}
        </svg>
        <ol>
          {items.map((x, k) => <li key={k} {...rv(k)}><span className="pyr-line" style={{ marginLeft: `${-((1 - (k + 0.5) / n) * 78 / 160) * 100}%` }} /><span className="pyr-t" data-fit><Rich text={x.label} /></span></li>)}
        </ol>
      </div>
    </div>
  );
}

function Tree({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = d.items ?? [];
  const root = items[0];
  if (!root) return null;
  const branches = items.slice(1).filter((x) => x.group === root.label || !x.group).slice(0, 6);
  return (
    <div className="ly ly-diagram dg-tree">
      <div className="tree-root" data-fit><Rich text={root.label} /></div>
      <div className="tree-row" style={{ gridTemplateColumns: `repeat(${Math.max(1, branches.length)}, minmax(0, 1fr))` }}>
        {branches.map((b, k) => {
          const leaves = items.filter((x) => x.group === b.label && x !== b).slice(0, 6);
          const r = rv(k);
          return (
            <div key={k} className={`tree-col ${r.className}`} style={r.style}>
              <div className="tree-branch" data-fit style={{ borderColor: SERIES[k % 6] }}><Rich text={b.label} /></div>
              {!!leaves.length && <ul>{leaves.map((l, j) => <li key={j} data-fit><Rich text={l.label} /></li>)}</ul>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Venn({ d, rv }: { d: DiagramData; rv: Rv }) {
  const items = d.items ?? [];
  const groups = ["left", "both", "right"].filter((g) => items.some((x) => x.group === g));
  return (
    <div className="ly ly-diagram dg-venn">
      <div className="venn">
        <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
          <ellipse cx="66" cy="50" rx="64" ry="49" fill={SERIES[0]} fillOpacity="0.2" stroke={SERIES[0]} strokeWidth="1" />
          <ellipse cx="134" cy="50" rx="64" ry="49" fill={SERIES[1]} fillOpacity="0.2" stroke={SERIES[1]} strokeWidth="1" />
        </svg>
        <b className="venn-t l"><Rich text={d.titles?.[0] ?? ""} /></b><b className="venn-t r"><Rich text={d.titles?.[1] ?? ""} /></b>
        {groups.map((g, k) => (
          <ul key={g} className={`venn-g ${g} ${rv(k).className}`} style={rv(k).style} data-fit-in="center">
            {items.filter((x) => x.group === g).map((x, j) => <li key={j}><Rich text={x.label} /></li>)}
          </ul>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   Simulation (PhET, CC BY 4.0 versions; see src/lib/sims.ts)
   ========================================================================== */
export function Simulation({ id, points, rv, live, language }: { id: string; points: string[]; rv: Rv; live: boolean; language?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const sim = SIMS[id];
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      e.stopImmediatePropagation(); // arrows and space belong to the simulation while it is open
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);
  if (!sim) return null;
  return (
    <div className="ly ly-sim" ref={root}>
      <ol className="act-list">
        {points.map((p, k) => <li key={k} {...rv(k)}><span className="act-num">{k + 1}</span><div data-fit><Rich text={p} /></div></li>)}
      </ol>
      <div className="sim-card">
        <button type="button" className="sim-open" disabled={!live} onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
          <span className="sim-play"><Icon name="play" size="100%" /></span>
          <b>{sim.title}</b>
          <span className="sim-hint">{slideWords(language).openSim}</span>
        </button>
        <p className="sim-credit">{SIM_CREDIT}</p>
      </div>
      {/* On the stage itself, not in the scaled slide body, so it fills the whole slide. */}
      {open && root.current?.closest(".stage") && createPortal(
        <div className="sim-full" onClick={(e) => e.stopPropagation()}>
          <iframe src={simUrl(id, language)} title={sim.title} allow="fullscreen" sandbox="allow-scripts allow-same-origin allow-popups" referrerPolicy="no-referrer" />
          <div className="sim-bar">
            <span>{SIM_CREDIT}</span>
            <button type="button" onClick={() => setOpen(false)}><Icon name="x" size="1.1em" />Back to slide</button>
          </div>
        </div>,
        root.current.closest(".stage")!,
      )}
    </div>
  );
}
