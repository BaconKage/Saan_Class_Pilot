import { docx, fileName, para, saveBlob } from "./docx";
import { paperLabels, paperStats, paperTimeText, sectionNote, type Paper } from "./paper";

const LETTER = "ABCDEF";
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];

/** The question paper, or its answer key, as a Word file the teacher can edit. */
export async function paperDocx(p: Paper, info: { school: string; grade: string; subject: string }, which: "paper" | "key") {
  const l = paperLabels(p);
  const b: string[] = [];
  if (info.school) b.push(para(info.school, { align: "center", b: true, size: 30, after: 40 }));
  b.push(para(p.title, { align: "center", b: true, size: 25, after: which === "key" ? 20 : 100 }));
  if (which === "key") b.push(para(l.answer_key, { align: "center", i: true, after: 100 }));
  b.push(para(`${l.class}: ${info.grade}\t${l.time}: ${paperTimeText(p, l)}`, { marks: true, after: 20 }));
  b.push(para(`${l.subject}: ${info.subject}\t${l.max_marks}: ${paperStats(p).total}`, { marks: true, after: which === "key" ? 60 : 120, rule: which === "key" }));
  if (which === "paper") {
    b.push(para(`${l.name}: ______________________________   ${l.roll_no}: __________   ${l.date}: __________`, { after: 100, rule: true }));
    if (p.instructions.length) {
      b.push(para(l.instructions, { b: true, before: 80, keepNext: true, after: 40 }));
      p.instructions.forEach((x, k) => b.push(para(`${k + 1}.\t${x}`, { indent: 420, hanging: 420, tabs: [420], after: 30 })));
    }
  }
  const Q = { indent: 520, hanging: 520, tabs: [520], marks: true };
  for (const s of p.sections) {
    const note = sectionNote(s, l);
    b.push(para(`${s.name.replace(/^Section\b/, l.section)}: ${note.types}\t${note.marks}`, { b: true, before: 260, after: 100, keepNext: true, marks: true, rule: true }));
    const firstAR = s.questions.find((q) => q.type === "assertion");
    for (const q of s.questions) {
      const mark = `\t[${q.marks}]`;
      if (which === "key") {
        b.push(para(`${q.n}.\t${q.answer}${mark}`, { ...Q, after: q.marking?.length ? 30 : 100 }));
        (q.marking ?? []).forEach((m) => b.push(para(`•\t${m}`, { indent: 860, hanging: 300, tabs: [860], after: 20, color: "555555", size: 20 })));
        if (q.or_answer) b.push(para(l.or, { align: "center", b: true, before: 40, after: 40 }), para(q.or_answer, { indent: 520 }));
        continue;
      }
      if (q === firstAR) b.push(para(l.assertion_direction, { i: true, before: 140, after: 20, shade: "F3F3F0", keepNext: true }));
      if (q === firstAR) l.assertion_options.forEach((o, k) => b.push(para(`(${LETTER[k]})\t${o}`, { indent: 460, hanging: 460, tabs: [460], after: 20, shade: "F3F3F0", keepNext: true })));
      const more = !!(q.options?.length || q.parts?.length || q.or_question); // keep a question and its choices on one page
      if (q.passage) b.push(para(`${q.n}.\t${q.passage}${q.question ? "" : mark}`, { ...Q, before: 130, keepNext: true }));
      if (q.question) b.push(q.passage ? para(`${q.question}${mark}`, { indent: 520, marks: true, keepNext: more }) : para(`${q.n}.\t${q.question}${mark}`, { ...Q, before: 130, keepNext: more }));
      const opts = q.options ?? [];
      const wide = opts.some((o) => o.replace(/\$[^$]+\$/g, "xxxx").length > 34);
      if (opts.length && wide) opts.forEach((o, k) => b.push(para(`(${LETTER[k]})\t${o}`, { indent: 980, hanging: 460, tabs: [980], after: 20, keepNext: k < opts.length - 1 })));
      else for (let k = 0; k < opts.length; k += 2) {
        b.push(para(`(${LETTER[k]})\t${opts[k]}${opts[k + 1] === undefined ? "" : `\t(${LETTER[k + 1]})\t${opts[k + 1]}`}`, { indent: 520, tabs: [980, 5100, 5560], after: 20, keepNext: k + 2 < opts.length }));
      }
      (q.parts ?? []).forEach((x, k) => b.push(para(`(${ROMAN[k] ?? k + 1})\t${x.text}${x.marks ? `\t[${x.marks}]` : ""}`, { indent: 1040, hanging: 520, tabs: [1040], marks: true, after: 40 })));
      if (q.or_question) b.push(para(l.or, { align: "center", b: true, before: 40, after: 40, keepNext: true }), para(q.or_question, { indent: 520 }));
    }
  }
  const title = which === "key" ? `${p.title} - Answer key` : p.title;
  saveBlob(await docx(b, title), fileName(title, "docx"));
}
