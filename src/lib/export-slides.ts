/**
 * Slides as files, made in the browser.
 * - PDF: every slide exactly as it looks, one per page. No print dialog, which many panels do not have.
 * - PowerPoint: text stays text the teacher can edit. A slide with formulas or a drawing carries that part as a picture,
 *   because PowerPoint cannot be handed our formulas and diagrams as live objects.
 */
import { toCanvas } from "html-to-image";
import { pointsForTeacher, type Slide } from "@/components/slides";
import { fileName, saveBlob } from "./docx";
import { plainText } from "@/components/rich";
import { slideWords } from "./slide-words";

/** The @font-face rules this page has really loaded, with the font files inside, so pictures use the right letters. */
async function loadedFontCss(): Promise<string> {
  await document.fonts.ready;
  const clean = (s: string) => s.replace(/["'\s]/g, "").toLowerCase();
  const key = (f: string, w: string, st: string, r: string) => [clean(f), w === "normal" ? "400" : w === "bold" ? "700" : w, st || "normal", clean(r || "U+0-10FFFF")].join("|");
  const loaded = new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => key(f.family, f.weight, f.style, f.unicodeRange)));
  const out: Promise<string>[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const g = (p: string) => r.style.getPropertyValue(p);
      if (!loaded.has(key(g("font-family"), g("font-weight") || "400", g("font-style"), g("unicode-range")))) continue;
      const url = g("src").match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!url) continue;
      out.push((async () => {
        const blob = await (await fetch(new URL(url, sheet.href ?? location.href))).blob();
        const data = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(blob); });
        return `@font-face{font-family:${g("font-family")};font-weight:${g("font-weight") || 400};font-style:${g("font-style") || "normal"};${g("unicode-range") ? `unicode-range:${g("unicode-range")};` : ""}src:url(${data})}`;
      })().catch(() => ""));
    }
  }
  return (await Promise.all(out)).join("\n");
}

/**
 * A picture lays text out again, and a difference of a hundredth of a pixel can push the last word onto a new line,
 * where it is cut off. Give every block of text a hair of extra width, and keep one-line text on one line.
 */
function steadyText(box: HTMLElement) {
  const blocks = new Set<HTMLElement>();
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    if (!walk.currentNode.nodeValue?.trim()) continue;
    let el = walk.currentNode.parentElement?.closest(".katex")?.parentElement ?? walk.currentNode.parentElement;
    while (el && el !== box && getComputedStyle(el).display === "inline") el = el.parentElement;
    if (el instanceof HTMLElement && el !== box) blocks.add(el);
  }
  const plan = [...blocks].map((el) => {
    const cs = getComputedStyle(el);
    const inner = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    return { el, was: el.getAttribute("style"), width: parseFloat(cs.width), one: inner < (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3) * 1.6 };
  });
  for (const p of plan) {
    if (p.one) p.el.style.whiteSpace = "nowrap";
    if (p.width) { p.el.style.width = `${p.width + 0.9}px`; p.el.style.maxWidth = "none"; }
  }
  return () => plan.forEach((p) => (p.was === null ? p.el.removeAttribute("style") : p.el.setAttribute("style", p.was)));
}

/** Show the off-screen print copies while they are being photographed. */
async function withStages<T>(box: HTMLElement, fn: (stages: HTMLElement[]) => Promise<T>): Promise<T> {
  box.classList.add("exporting");
  await new Promise((r) => setTimeout(r, 80)); // let the page draw them (a timer also runs when the tab is in the background)
  const undo = steadyText(box);
  try {
    return await fn([...box.querySelectorAll<HTMLElement>(".stage")]);
  } finally {
    undo();
    box.classList.remove("exporting");
  }
}

const blobOf = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), type, q));

export async function slidesPdf(box: HTMLElement, title: string, onStep: (n: number, of: number) => void) {
  const pages = await withStages(box, async (stages) => {
    const fontEmbedCSS = await loadedFontCss();
    const out: { data: Uint8Array; w: number; h: number }[] = [];
    for (const [k, st] of stages.entries()) {
      onStep(k + 1, stages.length);
      const c = await toCanvas(st, { pixelRatio: 1920 / st.offsetWidth, fontEmbedCSS, style: { borderRadius: "0", boxShadow: "none", border: "0", margin: "0" } });
      out.push({ data: new Uint8Array(await (await blobOf(c, "image/jpeg", 0.92)).arrayBuffer()), w: c.width, h: c.height });
    }
    return out;
  });
  saveBlob(pdfOfImages(pages, title), fileName(title, "pdf"));
}

/** A minimal PDF: one 16:9 page per JPEG. */
export function pdfOfImages(pages: { data: Uint8Array; w: number; h: number }[], title: string): Blob {
  const W = 960, H = 540;
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let len = 0;
  const put = (x: string | Uint8Array) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, ...body: (string | Uint8Array)[]) => { at[n] = len; put(`${n} 0 obj\n`); body.forEach(put); put("\nendobj\n"); };
  const hex = "FEFF" + [...title].flatMap((c) => c.length > 1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map((x) => x.toString(16).padStart(4, "0")).join("");
  put("%PDF-1.4\n");
  put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, k) => `${4 + k * 3} 0 R`).join(" ")}]>>`);
  obj(3, `<</Title<${hex}>/Producer(ClassPilot)>>`);
  pages.forEach((p, k) => {
    const n = 4 + k * 3;
    const draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.data.length}>>stream\n`, p.data, "\nendstream");
  });
  const xref = len;
  const count = 4 + pages.length * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, k) => `${String(at[k + 1]).padStart(10, "0")} 00000 n \n`).join("")}`);
  put(`trailer\n<</Size ${count}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

/* ---------- PowerPoint ---------- */
const INK = "16181D", INK2 = "3A3F48", MUTED = "6B717C", PAPER = "FBFAF7", LINE = "E3E1DA", CARD = "FFFFFF";
const NATIVE = new Set(["intro", "bullets", "summary", "activity", "steps", "compare", "fact", "example", "terms"]);
const hasMath = (s: Slide) => /\$[^$]+\$/.test(JSON.stringify([s.subheading, s.points, s.steps, s.compare, s.fact, s.terms]));

/** The largest size (points) at which the text fits a box measured in inches. */
function sizeFor(text: string, w: number, h: number, max: number, min = 11) {
  const wide = /[\u0900-\u0dff]/.test(text) ? 0.6 : 0.5;
  for (let pt = max; pt > min; pt -= 1) {
    const perLine = Math.max(1, Math.floor((w * 72) / (pt * wide)));
    const rows = text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0);
    if ((rows * pt * 1.3) / 72 <= h) return pt;
  }
  return min;
}

export async function slidesPptx(box: HTMLElement, slides: Slide[], o: { title: string; meta: string; language: string }, onStep: (n: number, of: number) => void) {
  const { default: Pptx } = await import("pptxgenjs");
  const p = new Pptx();
  p.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 inches
  p.title = o.title;
  const font = /^English$/i.test(o.language) ? "Segoe UI" : "Nirmala UI"; // both ship with Windows
  p.theme = { headFontFace: font, bodyFontFace: font };
  const acc = (getComputedStyle(document.documentElement).getPropertyValue("--brand").trim().match(/^#([0-9a-f]{6})$/i)?.[1] ?? "0F766E").toUpperCase();
  const rect = p.ShapeType.rect, round = p.ShapeType.roundRect, oval = p.ShapeType.ellipse;
  const t = plainText;
  const words = slideWords(o.language);

  await withStages(box, async (stages) => {
    const fontEmbedCSS = slides.some((s) => !NATIVE.has(s.layout) || hasMath(s)) ? await loadedFontCss() : "";
    for (const [k, s] of slides.entries()) {
      onStep(k + 1, slides.length);
      const pg = p.addSlide();
      pg.background = { color: PAPER };
      const text = (x: string, a: { x: number; y: number; w: number; h: number; max: number; min?: number; bold?: boolean; color?: string; align?: "left" | "center" | "right"; valign?: "top" | "middle" | "bottom"; italic?: boolean }) =>
        pg.addText(t(x), { x: a.x, y: a.y, w: a.w, h: a.h, margin: 0, fontFace: font, fontSize: sizeFor(t(x), a.w, a.h, a.max, a.min), bold: a.bold, italic: a.italic, color: a.color ?? INK, align: a.align ?? "left", valign: a.valign ?? "middle" });
      const num = (n: string, x: number, y: number, d = 0.5) =>
        pg.addText(n, { shape: oval, x, y, w: d, h: d, margin: 0, fill: { color: acc }, color: "FFFFFF", bold: true, fontFace: font, fontSize: Math.round(d * 28), align: "center", valign: "middle" });

      pg.addShape(rect, { x: 0, y: 7.42, w: 13.333 * ((k + 1) / slides.length), h: 0.08, fill: { color: acc }, line: { type: "none" } });
      pg.addText(`${k + 1} / ${slides.length}`, { x: 11.6, y: 6.85, w: 1, h: 0.35, margin: 0, align: "right", fontFace: font, fontSize: 11, color: MUTED });

      const X = 0.75, W = 11.83;
      let Y = 1.75, H = 4.85;
      if (s.layout !== "intro") {
        pg.addShape(rect, { x: X, y: 0.62, w: 0.09, h: 0.62, fill: { color: acc }, line: { type: "none" } });
        text(s.heading, { x: X + 0.28, y: 0.5, w: W - 0.28, h: 0.86, max: 32, bold: true });
        if (s.subheading && s.layout !== "example") { text(s.subheading, { x: X + 0.28, y: 1.36, w: W - 0.28, h: 0.42, max: 17, color: MUTED }); Y = 2; H = 4.6; }
        if (s.ask_the_class) text(s.ask_the_class, { x: X, y: 6.75, w: 10.4, h: 0.5, max: 15, color: acc, italic: true });
        else text(o.meta, { x: X, y: 6.85, w: 6, h: 0.35, max: 11, color: MUTED });
      }

      if (!NATIVE.has(s.layout) || hasMath(s)) {
        const stage = stages[k];
        const body = stage?.querySelector<HTMLElement>(".sl-body");
        if (!stage || !body) continue;
        const sr = stage.getBoundingClientRect(), br = body.getBoundingClientRect();
        const c = await toCanvas(body, { pixelRatio: 2, fontEmbedCSS, style: { margin: "0" } });
        const f = 13.333 / sr.width;
        pg.addImage({ data: c.toDataURL("image/png"), x: (br.left - sr.left) * f, y: (br.top - sr.top) * f, w: br.width * f, h: br.height * f, altText: t(s.heading) });
      } else switch (s.layout) {
        case "intro": {
          pg.addShape(rect, { x: 0, y: 0, w: 0.32, h: 7.5, fill: { color: acc }, line: { type: "none" } });
          const x0 = 1.1;
          text(o.meta, { x: x0, y: 1.45, w: 9, h: 0.4, max: 16, color: acc, bold: true });
          text(s.heading, { x: x0, y: 1.95, w: 11, h: 1.55, max: 50, min: 26, bold: true });
          if (s.subheading) text(s.subheading, { x: x0, y: 3.6, w: 10.5, h: 0.95, max: 24, color: INK2, valign: "top" });
          const pts = s.points ?? [];
          const h = Math.min(0.55, 2 / Math.max(1, pts.length));
          pts.forEach((x, j) => { pg.addShape(oval, { x: x0, y: 4.7 + j * h + h / 2 - 0.06, w: 0.12, h: 0.12, fill: { color: acc }, line: { type: "none" } }); text(x, { x: x0 + 0.32, y: 4.7 + j * h, w: 10.5, h, max: 19, color: INK2 }); });
          break;
        }
        case "compare": {
          const c = s.compare!;
          const n = c.rows.length + 1;
          const note = (s.points ?? []).join("  ");
          const rowH = Math.min(note ? 0.85 : 0.95, (H - (note ? 0.6 : 0)) / n);
          const all = c.rows.map((r) => `${t(r.left)}${t(r.right)}`).join("").length;
          const fs = all > 700 ? 14 : all > 420 ? 16 : 19;
          pg.addTable(
            [[c.left_title, c.right_title].map((x) => ({ text: t(x), options: { bold: true, color: "FFFFFF", fill: { color: acc }, fontSize: fs + 2 } })),
              ...c.rows.map((r) => [r.left, r.right].map((x) => ({ text: t(x), options: { color: INK, fill: { color: CARD }, fontSize: fs } })))],
            { x: X, y: Y, w: W, colW: [W / 2, W / 2], rowH, fontFace: font, valign: "middle", margin: [0.06, 0.18, 0.06, 0.18], border: { type: "solid", pt: 1, color: LINE } },
          );
          if (note) text(note, { x: X + 0.18, y: Math.min(Y + rowH * n + 0.15, Y + H - 0.5), w: W - 0.18, h: 0.5, max: 16, color: INK2 });
          break;
        }
        case "fact":
          text(s.fact?.value ?? "", { x: X, y: Y, w: W, h: 1.7, max: 88, min: 30, bold: true, color: acc, valign: "bottom" });
          text(s.fact?.label ?? "", { x: X, y: Y + 1.8, w: W, h: 0.9, max: 26, color: INK2, valign: "top" });
          (s.points ?? []).forEach((x, j, a) => text(x, { x: X, y: Y + 2.85 + j * (1.9 / a.length), w: W, h: 1.9 / a.length, max: 19 }));
          break;
        case "terms": {
          const list = s.terms ?? [];
          const cols = list.length > 3 ? 2 : 1, rows = Math.ceil(list.length / cols), cw = (W - (cols - 1) * 0.25) / cols, ch = Math.min(1.5, (H - (rows - 1) * 0.18) / rows);
          list.forEach((x, j) => {
            const x0 = X + (j % cols) * (cw + 0.25), y0 = Y + Math.floor(j / cols) * (ch + 0.18);
            pg.addShape(round, { x: x0, y: y0, w: cw, h: ch, rectRadius: 0.08, fill: { color: CARD }, line: { color: LINE, width: 1 } });
            text(x.term, { x: x0 + 0.2, y: y0 + 0.08, w: cw - 0.4, h: ch * 0.36, max: 18, bold: true, color: acc });
            text(x.meaning, { x: x0 + 0.2, y: y0 + ch * 0.42, w: cw - 0.4, h: ch * 0.52, max: 16, color: INK2, valign: "top" });
          });
          break;
        }
        case "steps": case "example": {
          const st = s.steps ?? [];
          let x0 = X, w = W;
          if (s.layout === "example") {
            pg.addShape(round, { x: X, y: Y, w: 4.1, h: H, rectRadius: 0.08, fill: { color: CARD }, line: { color: LINE, width: 1 } });
            text(words.problem, { x: X + 0.25, y: Y + 0.2, w: 3.6, h: 0.35, max: 13, bold: true, color: acc });
            text(s.subheading ?? "", { x: X + 0.25, y: Y + 0.65, w: 3.6, h: H - 0.9, max: 20, valign: "top" });
            x0 = X + 4.5; w = W - 4.5;
          }
          const ans = s.layout === "example" ? s.points?.[0] : undefined;
          const rows = st.length + (ans ? 1 : 0), h = Math.min(1.2, H / Math.max(1, rows));
          if (s.layout === "steps") Y += ((H - rows * h) / 2) * 0.6; // few items sit a little below the title, not under it
          st.forEach((x, j) => {
            const y = Y + j * h;
            num(String(j + 1), x0, y + h / 2 - 0.23, 0.46);
            text(x.title, { x: x0 + 0.7, y: y + 0.04, w: w - 0.7, h: x.detail ? h * 0.42 : h - 0.08, max: 24, bold: true, valign: x.detail ? "bottom" : "middle" });
            if (x.detail) text(x.detail, { x: x0 + 0.7, y: y + h * 0.47, w: w - 0.7, h: h * 0.5, max: 19, color: INK2, valign: "top" });
          });
          if (ans) {
            pg.addShape(round, { x: x0, y: Y + st.length * h + 0.06, w, h: h - 0.12, rectRadius: 0.08, fill: { color: acc }, line: { type: "none" } });
            text(ans, { x: x0 + 0.25, y: Y + st.length * h + 0.06, w: w - 0.5, h: h - 0.12, max: 20, bold: true, color: "FFFFFF" });
          }
          break;
        }
        default: { // bullets, summary, activity
          const act = s.layout === "activity";
          const w = act ? 8.4 : W;
          const pts = s.points ?? [];
          const h = Math.min(1.15, H / Math.max(1, pts.length));
          if (!act) Y += ((H - pts.length * h) / 2) * 0.6;
          pts.forEach((x, j) => {
            const y = Y + j * h;
            if (s.layout === "summary") pg.addText("✓", { shape: oval, x: X, y: y + h / 2 - 0.23, w: 0.46, h: 0.46, margin: 0, fill: { color: acc }, color: "FFFFFF", bold: true, fontFace: "Segoe UI Symbol", fontSize: 14, align: "center", valign: "middle" });
            else num(String(j + 1), X, y + h / 2 - 0.23, 0.46);
            text(x, { x: X + 0.72, y: y + 0.04, w: w - 0.72, h: h - 0.08, max: 26 });
          });
          if (act) {
            pg.addShape(oval, { x: 9.75, y: Y + 0.4, w: 2.6, h: 2.6, fill: { color: CARD }, line: { color: acc, width: 6 } });
            text(`${s.activity_minutes || 3}`, { x: 9.75, y: Y + 0.95, w: 2.6, h: 0.9, max: 48, bold: true, align: "center" });
            text(words.minutes, { x: 9.75, y: Y + 1.85, w: 2.6, h: 0.4, max: 15, color: MUTED, align: "center" });
          }
        }
      }
      const say = pointsForTeacher(s);
      const notes = [say.length && `Explain:\n${say.map((x) => `- ${t(x)}`).join("\n")}`, s.ask_the_class && `Ask the class: ${t(s.ask_the_class)}`, s.board_activity && `Board activity: ${t(s.board_activity)}`, s.visual_idea && `Idea for a visual: ${t(s.visual_idea)}`].filter(Boolean).join("\n\n");
      if (notes) pg.addNotes(notes);
    }
  });
  saveBlob((await p.write({ outputType: "blob" })) as Blob, fileName(o.title, "pptx"));
}
