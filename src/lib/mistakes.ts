import { lessonSlides, type Slide } from "./lesson";
import type { Paper, PaperQuestion } from "./paper";

/** What a teacher can say is wrong. */
export const REASONS = {
  fact: "Wrong fact",
  answer: "Wrong answer",
  language: "Language or spelling",
  syllabus: "Not in the syllabus",
  other: "Something else",
} as const;
export type Reason = keyof typeof REASONS;

export const NOTE_MAX = 1000;
export const REPORTS_PER_DAY = 30;
const EXCERPT_MAX = 4000;

/** One slide or question a report can point at. `text` is the copy kept with the report. */
export interface Place { n: number; name: string; text: string }

const LETTERS = "ABCDEFGH";
const join = (lines: (string | false | null | undefined)[]) => {
  const t = lines.map((l) => (l || "").trim()).filter(Boolean).join("\n");
  return t.length > EXCERPT_MAX ? `${t.slice(0, EXCERPT_MAX)}…` : t;
};
const listed = (label: string, v?: string) => (v?.trim() ? `${label}: ${v}` : "");

function slideText(s: Slide): string {
  return join([
    s.heading,
    s.subheading,
    s.formula?.latex && `$${s.formula.latex.replace(/^\$+|\$+$/g, "")}$`,
    s.formula?.caption,
    ...(s.formula?.terms ?? []).map((t) => `$${t.symbol}$: ${t.meaning}`),
    s.fact?.value && `${s.fact.value} ${s.fact.label ?? ""}`,
    ...(s.steps ?? []).map((x, k) => `${k + 1}. ${[x.title, x.detail].filter(Boolean).join(": ")}`),
    s.compare?.rows?.length ? `${s.compare.left_title} | ${s.compare.right_title}` : "",
    ...(s.compare?.rows ?? []).map((r) => `${r.left} | ${r.right}`),
    ...(s.points ?? []).map((p) => `• ${p}`),
    ...(s.terms ?? []).map((t) => `${t.term}: ${t.meaning}`),
    s.diagram ? listed("Picture", [s.diagram.name, ...((s.diagram as any).labels ?? []).map((l: any) => l.text)].filter(Boolean).join(", ")) : "",
    listed("Ask the class", s.ask_the_class),
    listed("Board activity", s.board_activity),
    listed("Draw or show", s.visual_idea),
  ]);
}

function quizText(q: any): string {
  return join([
    q.question,
    ...(q.options ?? []).map((o: string, k: number) => `${LETTERS[k]}. ${o}`),
    listed("Answer", q.options?.[q.answer_index] ? `${LETTERS[q.answer_index]}. ${q.options[q.answer_index]}` : ""),
    q.explanation,
  ]);
}

function paperText(q: PaperQuestion): string {
  return join([
    q.passage,
    q.question,
    ...(q.options ?? []).map((o, k) => `${LETTERS[k]}. ${o}`),
    ...(q.parts ?? []).map((p, k) => `(${k + 1}) ${p.text}`),
    listed("Answer", q.answer),
    ...(q.marking ?? []).map((m) => `• ${m}`),
    listed("OR", q.or_question),
    listed("Answer to OR", q.or_answer),
  ]);
}

/** The slides or questions of an item, numbered as the teacher sees them. A recap is one page, so it has none. */
export function reportPlaces(kind: string, content: any, language?: string): Place[] {
  if (kind === "lesson") return lessonSlides(content, language).map((s, k) => ({ n: k + 1, name: s.heading ?? "", text: slideText(s) }));
  if (kind === "quiz") return (content?.questions ?? []).map((q: any, k: number) => ({ n: k + 1, name: q.question ?? "", text: quizText(q) }));
  if (kind === "paper") {
    return ((content as Paper)?.sections ?? []).flatMap((s) => s.questions.map((q) => ({ n: q.n, name: q.question || q.passage || "", text: paperText(q) })));
  }
  return [];
}

/** The copy kept when a report is about the whole item. Only a recap is short enough to keep in full. */
export function wholeText(kind: string, c: any): string {
  if (kind !== "recap") return "";
  return join([
    c?.summary,
    ...(c?.notes ?? []).map((x: string, k: number) => `${k + 1}. ${x}`),
    ...(c?.key_terms ?? []).map((t: any) => `${t.term}: ${t.meaning}`),
    ...(c?.homework ?? []).map((x: string) => `• ${x}`),
    listed("Message for parents", c?.parent_message),
  ]);
}

export const placeWord = (kind: string) => (kind === "lesson" ? "Slide" : "Question");
