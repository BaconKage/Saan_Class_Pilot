/**
 * Places the right answer of each multiple-choice question at random.
 * Left to itself, the AI tends to go A, B, C, D, A, B… which students soon notice.
 */

/** Options that only make sense where they are: "Both A and B", "None of these", "इनमें से कोई नहीं". */
const FIXED = /\b(all|none|both|any|neither) of (the|these|them)\b|\babove\b|(^|[^A-Za-z$\\])\(?[A-D]\)?\s*(,|and|or|&|और|व|आणि)\s*\(?[A-D]\)?($|[^A-Za-z$])|इनमें से|उपर्युक्त|उपरोक्त|यांपैकी|वरील/i;
/** Text that points at an option by its letter, which would be wrong after a move. */
const BY_LETTER = /\boptions?\s+\(?[A-D]\b|(^|\s)\([A-D]\)/i;

function shuffled<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** One position per question: each letter used about equally, never three the same in a row, never A, B, C, D in order. */
export function answerPositions(count: number, letters = 4): number[] {
  const pool = Array.from({ length: Math.ceil(count / letters) }, () => shuffled(Array.from({ length: letters }, (_, i) => i))).flat().slice(0, count);
  let best = pool;
  for (let t = 0; t < 60; t++) {
    best = shuffled(pool);
    const triple = best.some((p, i) => i > 1 && p === best[i - 1] && p === best[i - 2]);
    const run = best.some((p, i) => i > 2 && [1, 2, 3].every((d) => (best[i - d] + d) % letters === p));
    if (!triple && !run) return best;
  }
  return best;
}

/** Moves the right option to `to`; the others keep their order. */
function place(options: string[], from: number, to: number) {
  const rest = options.filter((_, i) => i !== from);
  return [...rest.slice(0, to), options[from], ...rest.slice(to)];
}

const canMove = (options: string[], from: number, about: string) =>
  options.length === 4 && from >= 0 && from < 4 && !options.some((o) => FIXED.test(o)) && !BY_LETTER.test(about);

export function mixQuiz<Q extends { options: string[]; answer_index: number; explanation?: string }>(questions: Q[]): Q[] {
  const to = answerPositions(questions.length);
  return questions.map((x, k) =>
    canMove(x.options, x.answer_index, x.explanation ?? "") ? { ...x, options: place(x.options, x.answer_index, to[k]), answer_index: to[k] } : x);
}

/** Ignores dollar signs, spaces and a final full stop, so "$-8$." and "-8" count as the same. */
const plain = (t: string) => t.replace(/[$\s]/g, "").replace(/\.$/, "");
const sameAs = (options: string[], t: string) => {
  const hits = options.flatMap((o, i) => (plain(o) === plain(t) ? [i] : []));
  return hits.length === 1 ? hits[0] : -1;
};

/** Which option a written-out answer means: "B. Mass", "(B) Mass", "B" or only "Mass". Null when that is not certain. */
function readAnswer(options: string[], answer: string): { from: number; text: string } | null {
  const a = answer.trim();
  const whole = sameAs(options, a);
  const only = /^\(?([A-D])\)?\.?$/.exec(a);
  if (only) {
    const from = "ABCD".indexOf(only[1]);
    // A bare "C" can also be an option itself (carbon, coulomb). If the two readings differ, leave the question alone.
    return from < options.length && (whole < 0 || whole === from) ? { from, text: options[from] } : null;
  }
  if (whole >= 0) return { from: whole, text: a };
  const m = /^\(?([A-D])(\)?\s*[.):,-]?)\s+([\s\S]*)$/.exec(a);
  if (!m) return null;
  const text = m[3].trim();
  const byText = sameAs(options, text);
  if (byText >= 0) return { from: byText, text };
  const from = "ABCD".indexOf(m[1]);
  // "A form of energy" is a sentence, not option A, so a letter without a bracket or full stop is not enough.
  return m[2].trim() && from < options.length ? { from, text } : null;
}

/** For question papers the answer is written out ("B. Mass"), so its letter has to move with the option. */
export function mixPaperMcq<Q extends { type: string; options?: string[]; answer: string }>(questions: Q[]): Q[] {
  const to = answerPositions(questions.filter((x) => x.type === "mcq" && x.options).length);
  let k = 0;
  return questions.map((x) => {
    if (x.type !== "mcq" || !x.options) return x;
    const target = to[k++];
    const read = readAnswer(x.options, x.answer);
    if (!read) return x;
    const { from, text } = read;
    if (!canMove(x.options, from, text)) return { ...x, answer: `${"ABCD"[from]}. ${text}` };
    return { ...x, options: place(x.options, from, target), answer: `${"ABCD"[target]}. ${text}` };
  });
}
