"use client";
import katex from "katex";
import "katex/contrib/mhchem";
import { useMemo } from "react";
import { wrapBareMath } from "@/lib/math-text";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function tex(latex: string, display: boolean) {
  try {
    return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
  } catch {
    return `<code>${escapeHtml(latex)}</code>`;
  }
}

/** Text with inline maths ($...$, including \ce{} chemistry) and **bold**. Everything else is escaped. */
export function richHtml(text: string | null | undefined) {
  if (!text) return "";
  return wrapBareMath(String(text))
    .split(/(\$[^$\n]+?\$)/g)
    .map((part) =>
      part.length > 2 && part.startsWith("$") && part.endsWith("$")
        ? tex(part.slice(1, -1), false)
        : escapeHtml(part).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"),
    )
    .join("");
}

export function Rich({ text, as: Tag = "span", className }: { text: string | null | undefined; as?: any; className?: string }) {
  const html = useMemo(() => richHtml(text), [text]);
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** A display formula (raw LaTeX, no dollar signs). */
export function Formula({ latex, className }: { latex: string; className?: string }) {
  const html = useMemo(() => tex(latex.replace(/^\$+|\$+$/g, ""), true), [latex]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Symbols that have a plain character, so units such as Ω survive in copied text. */
const PLAIN: Record<string, string> = {
  Omega: "Ω", theta: "θ", mu: "μ", lambda: "λ", alpha: "α", beta: "β", gamma: "γ", rho: "ρ", sigma: "σ", omega: "ω", Delta: "Δ",
  leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", approx: "≈", propto: "∝", pm: "±", infty: "∞", angle: "∠", rightarrow: "→",
};

/** Plain text for copying (WhatsApp etc.): strips $ delimiters and common LaTeX. */
export function plainText(text: string | null | undefined) {
  if (!text) return "";
  return wrapBareMath(String(text)).replace(/\$([^$\n]+?)\$/g, (_, m: string) =>
    m
      .replace(/\\([a-zA-Z]+)/g, (cmd, name: string) => PLAIN[name] ?? cmd)
      .replace(/\\ce\{([^}]*)\}/g, "$1")
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
      .replace(/\\times/g, "×").replace(/\\div/g, "÷").replace(/\\cdot/g, "·")
      .replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\circ/g, "°").replace(/\\pi/g, "π")
      .replace(/\\sqrt\{([^}]*)\}/g, "√($1)").replace(/->/g, "→")
      .replace(/\^\{?2\}?/g, "²").replace(/\^\{?3\}?/g, "³")
      .replace(/\\[a-zA-Z]+/g, "").replace(/[{}]/g, "").replace(/\\ /g, " ").replace(/\s+/g, " ").trim(),
  );
}
