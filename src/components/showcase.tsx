"use client";
import { useEffect, useState } from "react";
import { SlideView, type Slide } from "./slides";

/** Real slides, rendered by the same engine teachers present with. */
export const SAMPLE_SLIDES: { theme: string; meta: string; s: Slide }[] = [
  {
    theme: "classic",
    meta: "Class 7 · Science",
    s: {
      layout: "cycle", icon: "drop", heading: "The water cycle",
      ask_the_class: "Where did the water in your glass come from?",
      steps: [
        { title: "Evaporation", detail: "The sun heats seas and lakes" },
        { title: "Condensation", detail: "Vapour cools into clouds" },
        { title: "Precipitation", detail: "Rain, snow or hail falls" },
        { title: "Collection", detail: "Rivers carry water back" },
      ],
    },
  },
  {
    theme: "chalk",
    meta: "Class 10 · Mathematics",
    s: {
      layout: "formula", icon: "sigma", heading: "The quadratic formula",
      formula: {
        latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", caption: "Roots of $ax^2 + bx + c = 0$",
        terms: [{ symbol: "a, b, c", meaning: "coefficients" }, { symbol: "b^2 - 4ac", meaning: "discriminant" }],
      },
    },
  },
  {
    theme: "sunny",
    meta: "Class 8 · Civics",
    s: {
      layout: "compare", icon: "landmark", heading: "Lok Sabha and Rajya Sabha",
      compare: {
        left_title: "Lok Sabha", right_title: "Rajya Sabha",
        rows: [
          { left: "Elected directly by the people", right: "Elected by state legislatures" },
          { left: "543 elected seats", right: "Up to 250 members, 12 nominated" },
          { left: "Term of five years", right: "Permanent; a third retire every two years" },
        ],
      },
    },
  },
  {
    theme: "ocean",
    meta: "Class 9 · Geography",
    s: {
      layout: "fact", icon: "globe", heading: "Did you know?",
      fact: { value: "71%", label: "of the Earth's surface is covered by water, but only about 3% of it is fresh" },
    },
  },
];

export function SlideShowcase({ interval = 4200, compact = false }: { interval?: number; compact?: boolean }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % SAMPLE_SLIDES.length), interval);
    return () => clearInterval(t);
  }, [paused, interval]);
  const cur = SAMPLE_SLIDES[i];
  return (
    <div className={`showcase ${compact ? "compact" : ""}`} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="showcase-panel">
        <div className={`stage th-${cur.theme}`} style={{ cursor: "default" }}>
          <div key={i} className="slide-anim next">
            <SlideView s={cur.s} index={i} total={SAMPLE_SLIDES.length} meta={cur.meta} />
          </div>
        </div>
      </div>
      <div className="showcase-dots" role="tablist" aria-label="Sample slides">
        {SAMPLE_SLIDES.map((x, k) => (
          <button key={k} role="tab" aria-selected={k === i} className={k === i ? "on" : ""} onClick={() => setI(k)}
            aria-label={x.s.heading}>
            {k === i && !paused && <i style={{ animationDuration: `${interval}ms` }} />}
          </button>
        ))}
      </div>
    </div>
  );
}
