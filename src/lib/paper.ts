/**
 * Question papers. The server decides the blueprint (sections, marks, and which questions test competency);
 * the AI only writes the questions into it, so marks always add up and the pattern always holds.
 *
 * CBSE Classes 11-12 (circular Acad-30/2024): 50% competency-focused, 20% select-response (MCQ), 30% constructed
 * response. The 70 and 80 mark layouts below are the ones CBSE uses for Science and Mathematics papers.
 */
export type QType = "mcq" | "assertion" | "fill" | "very_short" | "short" | "long" | "case";

export interface Slot { n: number; type: QType; marks: number; competency: boolean; choice: boolean }
export interface BlueprintSection { name: string; note: string; slots: Slot[] }

export interface PaperQuestion extends Slot {
  passage?: string;
  question: string;
  options?: string[];
  parts?: { text: string; marks: number }[];
  or_question?: string;
  answer: string;
  marking?: string[];
  or_answer?: string;
}
export interface PaperSection { name: string; questions: PaperQuestion[] }
/** The printed headings, in the paper's own language. Anything missing falls back to English. */
export interface PaperLabels {
  time: string; max_marks: string; class: string; subject: string; name: string; roll_no: string; date: string;
  instructions: string; section: string; or: string; answer_key: string; hours: string; minutes: string;
  mcq: string; assertion: string; fill: string; very_short: string; short: string; long: string; case: string;
  assertion_direction: string; assertion_options: string[];
}
export interface Paper { title: string; time_minutes: number; instructions: string[]; sections: PaperSection[]; labels?: Partial<PaperLabels> }

export const PAPER_MARKS = [20, 25, 40, 50, 70, 80];

const TYPE_LABEL: Record<QType, string> = {
  mcq: "Multiple choice", assertion: "Assertion and reason", fill: "Fill in the blank or true/false", very_short: "Very short answer",
  short: "Short answer", long: "Long answer", case: "Case based",
};
export const typeLabel = (t: QType) => TYPE_LABEL[t] ?? "Question";

type Row = [type: QType, count: number, marks: number];
const SENIOR: Record<number, Row[]> = {
  20: [["mcq", 5, 1], ["very_short", 2, 2], ["short", 2, 3], ["long", 1, 5]],
  25: [["mcq", 6, 1], ["very_short", 2, 2], ["short", 2, 3], ["case", 1, 4], ["long", 1, 5]],
  40: [["mcq", 10, 1], ["very_short", 4, 2], ["short", 3, 3], ["case", 2, 4], ["long", 1, 5]],
  50: [["mcq", 12, 1], ["very_short", 4, 2], ["short", 4, 3], ["case", 2, 4], ["long", 2, 5]],
  70: [["mcq", 16, 1], ["very_short", 5, 2], ["short", 7, 3], ["case", 2, 4], ["long", 3, 5]],
  80: [["mcq", 20, 1], ["very_short", 5, 2], ["short", 6, 3], ["long", 4, 5], ["case", 3, 4]],
};
const JUNIOR: Record<number, Row[]> = {
  20: [["mcq", 6, 1], ["fill", 6, 1], ["short", 4, 2]],
  25: [["mcq", 7, 1], ["fill", 6, 1], ["short", 6, 2]],
  40: [["mcq", 10, 1], ["fill", 8, 1], ["very_short", 5, 2], ["short", 4, 3]],
  50: [["mcq", 10, 1], ["fill", 10, 1], ["very_short", 9, 2], ["short", 4, 3]],
  70: [["mcq", 15, 1], ["fill", 10, 1], ["very_short", 9, 2], ["short", 9, 3]],
  80: [["mcq", 15, 1], ["fill", 15, 1], ["very_short", 10, 2], ["short", 10, 3]],
};

/** Share of marks for competency questions (using an idea in a new situation, not only remembering it). */
export function competencyTarget(grade: string) {
  const g = Number(grade);
  return g >= 9 ? 0.5 : g >= 6 ? 0.4 : 0.3;
}

export function paperTime(marks: number) {
  return marks >= 70 ? 180 : marks >= 50 ? 120 : marks >= 40 ? 90 : marks >= 25 ? 50 : 40;
}

export function blueprint(grade: string, wanted: number): { marks: number; sections: BlueprintSection[] } {
  const marks = PAPER_MARKS.includes(wanted) ? wanted : 40;
  const g = Number(grade);
  const rows = (g >= 1 && g <= 5 ? JUNIOR : SENIOR)[marks];
  let n = 0;
  const sections = rows.map(([type, count, m], i): BlueprintSection => ({
    name: `Section ${"ABCDEF"[i]}`,
    note: `${TYPE_LABEL[type]} questions: ${count} × ${m} = ${count * m} mark${count * m === 1 ? "" : "s"}`,
    slots: Array.from({ length: count }, (_, k) => ({
      n: ++n,
      // Classes 9-12: the last two one-mark questions are assertion and reason, as in CBSE papers.
      type: type === "mcq" && g >= 9 && marks >= 40 && k >= count - 2 ? "assertion" : type,
      marks: m, competency: type === "case", choice: type === "long",
    })),
  }));

  // Tag further questions as competency until the target share is reached, spread across the sections.
  const target = competencyTarget(grade) * marks;
  let have = sum(sections.flatMap((s) => s.slots).filter((s) => s.competency));
  const keepMcq = Math.round(0.2 * marks); // plain MCQs stay at about 20% of the marks
  const pools = sections.map((s) => {
    const slots = s.slots.filter((x) => !x.competency);
    return s.slots[0].marks === 1 && s.slots[0].type !== "fill" ? slots.slice(Math.min(slots.length, keepMcq)) : slots.slice().reverse();
  });
  while (have < target) {
    // Prefer a question that still fits the remaining share, from the section with most marks left.
    const open = pools.filter((p) => p.length);
    const fits = open.filter((p) => p[0].marks <= Math.ceil(target - have));
    const pool = (fits.length ? fits : open).sort((a, b) => b.length * b[0].marks - a.length * a[0].marks)[0];
    if (!pool) break;
    const slot = pool.shift()!;
    slot.competency = true;
    have += slot.marks;
  }
  return { marks, sections };
}

const sum = (s: { marks: number }[]) => s.reduce((a, x) => a + (Number(x.marks) || 0), 0);

export function paperStats(p: Paper) {
  const all = (p.sections ?? []).flatMap((s) => s.questions ?? []);
  const total = sum(all);
  const share = (f: (q: PaperQuestion) => boolean) => (total ? Math.round((100 * sum(all.filter(f))) / total) : 0);
  return { questions: all.length, total, competency: share((q) => q.competency), mcq: share((q) => q.type === "mcq" || q.type === "assertion") };
}

export const timeText = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} hour${h > 1 ? "s" : ""}` : "", m ? `${m} minutes` : ""].filter(Boolean).join(" ") || "—";
};

const LABELS: PaperLabels = {
  time: "Time allowed", max_marks: "Maximum marks", class: "Class", subject: "Subject", name: "Name", roll_no: "Roll no.", date: "Date",
  instructions: "General instructions", section: "Section", or: "OR", answer_key: "Answer key and marking scheme", hours: "hours", minutes: "minutes",
  ...TYPE_LABEL,
  assertion_direction: "For the assertion and reason questions, choose the correct option:",
  assertion_options: [
    "Both A and R are true, and R is the correct explanation of A.",
    "Both A and R are true, but R is not the correct explanation of A.",
    "A is true, but R is false.",
    "A is false, but R is true.",
  ],
};
export const LABEL_KEYS = Object.keys(LABELS) as (keyof PaperLabels)[];

export function paperLabels(p: Paper): PaperLabels {
  const own = Object.fromEntries(Object.entries(p.labels ?? {}).filter(([, v]) => (Array.isArray(v) ? v.length === 4 && v.every((x) => x?.trim()) : v?.trim())));
  return { ...LABELS, ...own };
}

/** Time in the paper's language: "1 hour 30 minutes" in English, "1 घंटा…" labels otherwise. */
export function paperTimeText(p: Paper, l: PaperLabels) {
  if (l.hours === LABELS.hours) return timeText(p.time_minutes);
  const h = Math.floor(p.time_minutes / 60), m = p.time_minutes % 60;
  return [h ? `${h} ${l.hours}` : "", m ? `${m} ${l.minutes}` : ""].filter(Boolean).join(" ");
}

/** "Multiple choice   10 × 1 = 10", worked out from the questions so edits stay correct. */
export function sectionNote(s: PaperSection, l: PaperLabels) {
  const types = [...new Set(s.questions.map((q) => l[q.type]))].join(", ");
  const total = sum(s.questions);
  const same = s.questions.every((q) => q.marks === s.questions[0]?.marks);
  return { types, marks: same && s.questions.length ? `${s.questions.length} × ${s.questions[0].marks} = ${total}` : String(total) };
}
