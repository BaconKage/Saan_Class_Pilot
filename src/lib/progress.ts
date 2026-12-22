/** How the class results are read: shared by the Progress page and the monthly report. */
export interface Concept { grade: string; section: string | null; subject: string; topic: string; concept: string; answered: number; correct: number; quizzes?: number; last_at?: string }

/** Below this many answers a percentage says little, so nothing is called weak. */
export const MIN_ANSWERS = 8;

export type Level = "weak" | "revise" | "secure" | "few";
export const LEVEL: Record<Level, { label: string; icon: string }> = {
  weak: { label: "Teach again", icon: "alert" },
  revise: { label: "Revise", icon: "cycle" },
  secure: { label: "Understood", icon: "check" },
  few: { label: "Too few answers", icon: "info" },
};
export const share = (c: { answered: number; correct: number }) => (c.answered ? c.correct / c.answered : 0);
export function level(c: { answered: number; correct: number }): Level {
  if (c.answered < MIN_ANSWERS) return "few";
  const s = share(c);
  return s < 0.5 ? "weak" : s < 0.75 ? "revise" : "secure";
}

export interface Group { key: string; grade: string; section: string | null; subject: string; list: Concept[] }
export function groupByClass(rows: Concept[]): Group[] {
  const m = new Map<string, Group>();
  for (const r of rows) {
    const key = [r.grade, r.section ?? "", r.subject].join("|");
    if (!m.has(key)) m.set(key, { key, grade: r.grade, section: r.section, subject: r.subject, list: [] });
    m.get(key)!.list.push(r);
  }
  const order: Record<Level, number> = { weak: 0, revise: 1, secure: 2, few: 3 };
  for (const g of m.values()) g.list.sort((a, b) => order[level(a)] - order[level(b)] || share(a) - share(b));
  return [...m.values()].sort((a, b) => Number(a.grade) - Number(b.grade) || (a.section ?? "").localeCompare(b.section ?? "") || a.subject.localeCompare(b.subject));
}
export const className = (g: { grade: string; section?: string | null }) => `Class ${g.grade}${g.section ? ` ${g.section}` : ""}`;
