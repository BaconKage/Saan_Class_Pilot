/**
 * Word (.docx) files, written in the browser. A question paper stays fully editable in Word, and its formulas become
 * real Word equations: LaTeX -> MathML (KaTeX) -> Office Math.
 */
import katex from "katex";
import "katex/contrib/mhchem";

export const xml = (s: string) =>
  // eslint-disable-next-line no-control-regex
  String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------- LaTeX to Office Math ---------- */
const mrun = (t: string, plain = false) =>
  t ? `<m:r>${plain ? `<m:rPr><m:sty m:val="p"/></m:rPr>` : ""}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${xml(t)}</m:t></m:r>` : "";
const wrap = (tag: string, inner: string) => `<m:${tag}>${inner}</m:${tag}>`;
const ACCENT: Record<string, string> = { "^": "\u0302", "ˆ": "\u0302", "~": "\u0303", "˜": "\u0303", "→": "\u20d7", "⃗": "\u20d7", "˙": "\u0307", "¨": "\u0308" };

/** The sub/superscript inside harmless wrappers, if that is all this element holds. */
function script(el: Element): Element | null {
  let x: Element | undefined = el;
  while (x && ["mrow", "mstyle", "mpadded"].includes(x.localName) && x.children.length === 1) x = x.children[0];
  return x && ["msub", "msup", "msubsup"].includes(x.localName) ? x : null;
}

function kids(el: Element, from = 0): string {
  const out: string[] = [];
  for (const k of [...el.children].slice(from)) {
    // Chemistry puts the 2 of H2O on an invisible base; Word needs it on the H itself.
    const s = script(k);
    if (s && !omml(s.children[0])) {
      const prev = out.at(-1);
      const base = prev && !prev.endsWith("> </m:t></m:r>") ? out.pop()! : mrun("\u200b", true);
      const [a, b] = [omml(s.children[1]), omml(s.children[2])];
      if (!a && !b) out.push(base);
      else if (s.localName === "msub" || (s.localName === "msubsup" && !b)) out.push(wrap("sSub", wrap("e", base) + wrap("sub", a)));
      else if (s.localName === "msup" || !a) out.push(wrap("sSup", wrap("e", base) + wrap("sup", s.localName === "msup" ? a : b)));
      else out.push(wrap("sSubSup", wrap("e", base) + wrap("sub", a) + wrap("sup", b)));
      continue;
    }
    const x = omml(k);
    if (x) out.push(x);
  }
  return out.join("");
}

function omml(el: Element | undefined): string {
  if (!el) return "";
  const c = [...el.children];
  const text = (el.textContent ?? "").replace(/[\u2061-\u2064\u200b]/g, "");
  switch (el.localName) {
    case "mi": return mrun(text, text.length > 1 || el.getAttribute("mathvariant") === "normal");
    case "mn": case "mtext": case "ms": return mrun(text, true);
    case "mo": return mrun(text, true);
    case "mspace": return parseFloat(el.getAttribute("width") ?? "0") >= 0.16 ? mrun(" ", true) : "";
    case "mfrac": {
      const bare = /^0(\D|$)/.test(el.getAttribute("linethickness") ?? "");
      return wrap("f", (bare ? `<m:fPr><m:type m:val="noBar"/></m:fPr>` : "") + wrap("num", omml(c[0])) + wrap("den", omml(c[1])));
    }
    case "msup": return wrap("sSup", wrap("e", omml(c[0])) + wrap("sup", omml(c[1])));
    case "msub": return wrap("sSub", wrap("e", omml(c[0])) + wrap("sub", omml(c[1])));
    case "msubsup": return wrap("sSubSup", wrap("e", omml(c[0])) + wrap("sub", omml(c[1])) + wrap("sup", omml(c[2])));
    case "msqrt": return wrap("rad", `<m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>` + wrap("e", kids(el)));
    case "mroot": return wrap("rad", wrap("deg", omml(c[1])) + wrap("e", omml(c[0])));
    case "mover": {
      const top = (c[1]?.textContent ?? "").trim();
      if (["‾", "¯", "ˉ", "―", "_"].includes(top)) return wrap("bar", `<m:barPr><m:pos m:val="top"/></m:barPr>` + wrap("e", omml(c[0])));
      if (ACCENT[top] && (c[0]?.textContent ?? "").length <= 3) return wrap("acc", `<m:accPr><m:chr m:val="${ACCENT[top]}"/></m:accPr>` + wrap("e", omml(c[0])));
      return wrap("limUpp", wrap("e", omml(c[0])) + wrap("lim", omml(c[1])));
    }
    case "munder": return wrap("limLow", wrap("e", omml(c[0])) + wrap("lim", omml(c[1])));
    case "munderover": return wrap("limUpp", wrap("e", wrap("limLow", wrap("e", omml(c[0])) + wrap("lim", omml(c[1])))) + wrap("lim", omml(c[2])));
    case "mtable": return wrap("m", c.map((r) => wrap("mr", [...r.children].map((d) => wrap("e", kids(d))).join(""))).join(""));
    case "annotation": case "mphantom": return "";
    case "semantics": return omml(c[0]);
    default: return kids(el); // math, mrow, mstyle, mpadded, menclose…
  }
}

export function latexToOmml(latex: string): string {
  try {
    const html = katex.renderToString(latex, { output: "mathml", throwOnError: true, strict: "ignore" });
    const math = html.match(/<math[\s\S]*<\/math>/)?.[0];
    if (!math) throw new Error("no maths");
    const doc = new DOMParser().parseFromString(math, "text/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("bad maths");
    return `<m:oMath>${omml(doc.documentElement)}</m:oMath>`;
  } catch {
    return run(latex); // keep the source rather than lose the formula
  }
}

/* ---------- Text ---------- */
interface RunStyle { b?: boolean; i?: boolean; size?: number; color?: string }
function run(text: string, st: RunStyle = {}) {
  const p = `${st.b ? "<w:b/><w:bCs/>" : ""}${st.i ? "<w:i/><w:iCs/>" : ""}${st.color ? `<w:color w:val="${st.color}"/>` : ""}${st.size ? `<w:sz w:val="${st.size}"/><w:szCs w:val="${st.size}"/>` : ""}`;
  return text
    .split("\t")
    .map((t, k) => `${k ? "<w:r><w:tab/></w:r>" : ""}${t ? `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ""}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>` : ""}`)
    .join("");
}

/** The app's text format: $maths$, **bold**, plain. */
export function richRuns(text: string, st: RunStyle = {}) {
  return String(text ?? "")
    .split(/(\$[^$\n]+?\$)/g)
    .map((part) =>
      part.length > 2 && part.startsWith("$") && part.endsWith("$")
        ? latexToOmml(part.slice(1, -1))
        : part.split(/(\*\*.+?\*\*)/g).map((x) => (/^\*\*.+\*\*$/.test(x) ? run(x.slice(2, -2), { ...st, b: true }) : run(x, st))).join(""),
    )
    .join("");
}

export interface ParaStyle extends RunStyle {
  align?: "left" | "center"; before?: number; after?: number; indent?: number; hanging?: number;
  /** A right-hand column for marks. */
  marks?: boolean; tabs?: number[]; keepNext?: boolean; rule?: boolean; shade?: string; pageBreak?: boolean;
}
export const TEXT_WIDTH = 9746; // A4 with 19 mm side margins, in twentieths of a point

export function para(text: string, s: ParaStyle = {}) {
  const tabs = [...(s.tabs ?? []).map((t) => `<w:tab w:val="left" w:pos="${t}"/>`), s.marks ? `<w:tab w:val="right" w:pos="${TEXT_WIDTH}"/>` : ""].join("");
  const pPr = [
    s.keepNext ? "<w:keepNext/>" : "",
    s.pageBreak ? "<w:pageBreakBefore/>" : "",
    s.rule ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="444444"/></w:pBdr>` : "",
    s.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${s.shade}"/>` : "",
    tabs ? `<w:tabs>${tabs}</w:tabs>` : "",
    `<w:spacing w:before="${s.before ?? 0}" w:after="${s.after ?? 80}"/>`,
    s.indent || s.hanging ? `<w:ind w:left="${s.indent ?? 0}"${s.hanging ? ` w:hanging="${s.hanging}"` : ""}/>` : "",
    s.align ? `<w:jc w:val="${s.align}"/>` : "",
  ].join("");
  // Line breaks inside a question (assertion and reason) stay as separate lines.
  const inner = String(text ?? "").split("\n").map((l) => richRuns(l, s)).join("<w:r><w:br/></w:r>");
  return `<w:p><w:pPr>${pPr}</w:pPr>${inner}</w:p>`;
}

/** Build the file. `body` is a list of paragraphs from para(). */
export async function docx(body: string[], title: string): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const NS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"`;
  const head = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
  const z = new JSZip();
  z.file("[Content_Types].xml", `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  z.file("_rels/.rels", `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  z.file("docProps/core.xml", `${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title></cp:coreProperties>`);
  z.file("word/_rels/document.xml.rels", `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`);
  // Nirmala UI ships with Windows and covers every Indian script; Office picks it for those characters.
  z.file("word/styles.xml", `${head}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:eastAsia="Nirmala UI" w:cs="Nirmala UI"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  z.file("word/footer1.xml", `${head}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`);
  z.file("word/document.xml", `${head}<w:document ${NS}><w:body>${body.join("")}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1080" w:bottom="1020" w:left="1080" w:header="567" w:footer="510" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
}

export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
export const fileName = (s: string, ext: string) =>
  `${s.replace(/\$[^$]*\$/g, "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "ClassPilot"}.${ext}`;
