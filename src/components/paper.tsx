"use client";
import { useState } from "react";
import { Rich } from "./rich";
import { Icon } from "./icons";
import { LETTERS } from "./client";
import { toast } from "./ui";
import { paperLabels, paperStats, paperTimeText, sectionNote, typeLabel, type Paper, type PaperLabels, type PaperQuestion, type QType } from "@/lib/paper";

export interface PaperInfo { school: string; grade: string; subject: string }

/** Text that may hold line breaks (assertion and reason). */
function Lines({ text }: { text: string }) {
  return <>{String(text ?? "").split("\n").map((l, k) => <span key={k} className="pl"><Rich text={l} /></span>)}</>;
}

export function PaperView({ paper, info }: { paper: Paper; info: PaperInfo }) {
  const [tab, setTab] = useState<"paper" | "key">("paper");
  const [busy, setBusy] = useState(false);
  const l = paperLabels(paper);
  const st = paperStats(paper);

  async function word() {
    setBusy(true);
    try {
      const { paperDocx } = await import("@/lib/paper-docx");
      await paperDocx(paper, info, tab);
    } catch (e) {
      console.error(e);
      toast("The Word file could not be made. Please try again.", "bad");
    }
    setBusy(false);
  }

  return (
    <div className="paper-wrap">
      <div className="paper-bar noprint">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === "paper"} className={tab === "paper" ? "on" : ""} onClick={() => setTab("paper")}>Question paper</button>
          <button role="tab" aria-selected={tab === "key"} className={tab === "key" ? "on" : ""} onClick={() => setTab("key")}>Answer key</button>
        </div>
        <div className="spacer" />
        <button className="secondary" onClick={() => window.print()}><Icon name="print" size={17} />Print or save as PDF</button>
        <button className="secondary" disabled={busy} onClick={word}>{busy ? <span className="spinner dark" /> : <Icon name="download" size={17} />}Word</button>
      </div>

      <div className="paper-cols">
        <article className="sheet">
          <header className="sheet-head">
            <div className="sheet-school">{info.school}</div>
            <h2><Rich text={paper.title} /></h2>
            {tab === "key" && <div className="sheet-key">{l.answer_key}</div>}
            <div className="sheet-meta">
              <span>{l.class}: <b>{info.grade}</b></span><span>{l.subject}: <b>{info.subject}</b></span>
              <span>{l.time}: <b>{paperTimeText(paper, l)}</b></span><span>{l.max_marks}: <b>{st.total}</b></span>
            </div>
            {tab === "paper" && <div className="sheet-fill"><span>{l.name}</span><span className="short">{l.roll_no}</span><span className="short">{l.date}</span></div>}
          </header>
          {tab === "paper" && paper.instructions.length > 0 && (
            <section className="sheet-inst">
              <h3>{l.instructions}</h3>
              <ol>{paper.instructions.map((x, k) => <li key={k}><Rich text={x} /></li>)}</ol>
            </section>
          )}
          {paper.sections.map((s) => {
            const note = sectionNote(s, l);
            const firstAR = s.questions.find((q) => q.type === "assertion");
            return (
              <section key={s.name} className="sheet-sec">
                <h3><span>{s.name.replace(/^Section\b/, l.section)}</span><i>{note.types}</i><b>{note.marks}</b></h3>
                {s.questions.map((q) => (
                  <div key={q.n}>
                    {tab === "paper" && q === firstAR && (
                      <div className="ar-note">
                        <p>{l.assertion_direction}</p>
                        <ol>{l.assertion_options.map((o, k) => <li key={k}><b>({LETTERS[k]})</b> {o}</li>)}</ol>
                      </div>
                    )}
                    {tab === "paper" ? <Question q={q} l={l} /> : <Answer q={q} l={l} />}
                  </div>
                ))}
              </section>
            );
          })}
        </article>

        <aside className="paper-side noprint">
          <div className="card">
            <h3>About this paper</h3>
            <dl className="side-stats">
              <div><dt>Questions</dt><dd>{st.questions}</dd></div>
              <div><dt>Marks</dt><dd>{st.total}</dd></div>
              <div><dt>Competency questions</dt><dd>{st.competency}%</dd></div>
              <div><dt>One-mark choice questions</dt><dd>{st.mcq}%</dd></div>
            </dl>
            <p className="small muted">Shares are by marks. A dot beside a question marks a competency question. It is not printed.</p>
          </div>
          <p className="small muted">Read every question and answer before you print. AI can make mistakes, and you know your class best.</p>
        </aside>
      </div>
    </div>
  );
}

function Question({ q, l }: { q: PaperQuestion; l: PaperLabels }) {
  const long = (q.options ?? []).some((o) => o.replace(/\$[^$]+\$/g, "xxxx").length > 34);
  return (
    <div className="pq">
      <span className="pq-n">{q.n}.{q.competency && <i className="comp-dot" title="Competency question" />}</span>
      <div className="pq-body">
        {q.passage && <p className="pq-passage"><Lines text={q.passage} /></p>}
        {q.question && <p><Lines text={q.question} /></p>}
        {!!q.options?.length && (
          <ol className={`pq-opts ${long ? "long" : ""}`}>
            {q.options.map((o, k) => <li key={k}><span>({LETTERS[k]})</span><Rich text={o} /></li>)}
          </ol>
        )}
        {!!q.parts?.length && (
          <ol className="pq-parts">
            {q.parts.map((p, k) => <li key={k}><span>({roman(k)})</span><div><Rich text={p.text} /></div>{p.marks > 0 && <b>[{p.marks}]</b>}</li>)}
          </ol>
        )}
        {q.or_question && <><div className="pq-or">{l.or}</div><p><Lines text={q.or_question} /></p></>}
      </div>
      <b className="pq-m">[{q.marks}]</b>
    </div>
  );
}

function Answer({ q, l }: { q: PaperQuestion; l: PaperLabels }) {
  return (
    <div className="pq">
      <span className="pq-n">{q.n}.</span>
      <div className="pq-body">
        <p><Lines text={q.answer} /></p>
        {!!q.marking?.length && <ul className="pq-marking">{q.marking.map((m, k) => <li key={k}><Rich text={m} /></li>)}</ul>}
        {q.or_answer && <><div className="pq-or">{l.or}</div><p><Lines text={q.or_answer} /></p></>}
      </div>
      <b className="pq-m">[{q.marks}]</b>
    </div>
  );
}

const roman = (k: number) => ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"][k] ?? String(k + 1);

/* ---------------- Editing ---------------- */
export function PaperEditor({ c, upd }: { c: Paper; upd: (fn: (p: Paper) => void) => void }) {
  const st = paperStats(c);
  return (
    <>
      <div className="card stack">
        <div className="fields2">
          <div className="field"><label>Time (minutes)</label>
            <input type="number" min={5} max={240} value={c.time_minutes} onChange={(e) => upd((n) => (n.time_minutes = Number(e.target.value)))} /></div>
          <div className="field"><label>Total marks</label><input readOnly value={`${st.total} marks from ${st.questions} questions`} /></div>
        </div>
        <div className="field"><label>General instructions (one per line)</label>
          <textarea rows={4} value={c.instructions.join("\n")} onChange={(e) => upd((n) => (n.instructions = e.target.value.split("\n")))} /></div>
      </div>
      {c.sections.map((s, i) => (
        <div key={i} className="stack">
          <h2 className="ed-sec">{s.name}</h2>
          {s.questions.map((q, k) => (
            <QuestionEditor key={q.n + ":" + k} q={q}
              set={(fn) => upd((n) => fn(n.sections[i].questions[k]))}
              remove={() => upd((n) => { n.sections[i].questions.splice(k, 1); renumber(n); })} />
          ))}
          <button type="button" className="secondary" onClick={() => upd((n) => {
            const list = n.sections[i].questions;
            const last = list[list.length - 1];
            list.push({ n: 0, type: last?.type ?? "short", marks: last?.marks ?? 1, competency: false, choice: false, question: "", options: last?.type === "mcq" ? ["", "", "", ""] : [], parts: [], answer: "", marking: [] });
            renumber(n);
          })}><Icon name="plus" size={16} />Add a question to {s.name}</button>
        </div>
      ))}
    </>
  );
}

export function renumber(p: Paper) {
  let n = 0;
  p.sections.forEach((s) => s.questions.forEach((q) => (q.n = ++n)));
}

/** Tidy what the teacher typed before saving. */
export function cleanPaper(p: Paper) {
  p.instructions = p.instructions.map((x) => x.trim()).filter(Boolean);
  p.sections.forEach((s) => {
    s.questions = s.questions.filter((q) => q.question.trim() || q.passage?.trim());
    s.questions.forEach((q) => {
      q.marking = (q.marking ?? []).map((x) => x.trim()).filter(Boolean);
      q.parts = (q.parts ?? []).filter((x) => x.text.trim());
    });
  });
  p.sections = p.sections.filter((s) => s.questions.length);
  renumber(p);
}

const TYPES: QType[] = ["mcq", "assertion", "fill", "very_short", "short", "long", "case"];

function QuestionEditor({ q, set, remove }: { q: PaperQuestion; set: (fn: (q: PaperQuestion) => void) => void; remove: () => void }) {
  return (
    <div className="card stack">
      <div className="row qed-head">
        <b>Question {q.n}</b>
        <select aria-label="Type" value={q.type} onChange={(e) => set((x) => { x.type = e.target.value as QType; if (x.type === "mcq" && !x.options?.length) x.options = ["", "", "", ""]; if (x.type !== "mcq") x.options = []; })}>
          {TYPES.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
        <label className="inline">Marks <input type="number" min={1} max={20} value={q.marks} onChange={(e) => set((x) => (x.marks = Math.max(1, Number(e.target.value) || 1)))} /></label>
        <label className="inline"><input type="checkbox" checked={q.competency} onChange={(e) => set((x) => (x.competency = e.target.checked))} />Competency</label>
        <div className="spacer" />
        <button type="button" className="ghost" onClick={remove}>Remove</button>
      </div>
      {(q.type === "case" || q.passage) && <div className="field"><label>Case or passage</label><textarea rows={4} value={q.passage ?? ""} onChange={(e) => set((x) => (x.passage = e.target.value))} /></div>}
      <div className="field"><label>Question</label><textarea rows={2} value={q.question} onChange={(e) => set((x) => (x.question = e.target.value))} /></div>
      {/\$/.test(q.question) && <div className="preview-line"><Lines text={q.question} /></div>}
      {!!q.options?.length && q.options.map((o, j) => (
        <div key={j} className="row" style={{ flexWrap: "nowrap" }}>
          <b>{LETTERS[j]}</b><input aria-label={`Option ${LETTERS[j]}`} value={o} onChange={(e) => set((x) => (x.options![j] = e.target.value))} style={{ flex: 1 }} />
        </div>
      ))}
      {(q.type === "case" || q.type === "long" || !!q.parts?.length) && (
        <div className="field">
          <label>Parts</label>
          {(q.parts ?? []).map((p, j) => (
            <div key={j} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
              <input aria-label={`Part ${j + 1}`} value={p.text} style={{ flex: 1 }} onChange={(e) => set((x) => (x.parts![j].text = e.target.value))} />
              <input aria-label="Marks" type="number" min={0} max={20} value={p.marks} style={{ width: 76 }} onChange={(e) => set((x) => (x.parts![j].marks = Number(e.target.value) || 0))} />
              <button type="button" className="ghost" aria-label="Remove part" onClick={() => set((x) => x.parts!.splice(j, 1))}><Icon name="x" size={16} /></button>
            </div>
          ))}
          <button type="button" className="linkish" onClick={() => set((x) => (x.parts = [...(x.parts ?? []), { text: "", marks: 1 }]))}><Icon name="plus" size={15} />Add part</button>
        </div>
      )}
      <div className="fields2">
        <div className="field"><label>Answer</label><textarea rows={3} value={q.answer} onChange={(e) => set((x) => (x.answer = e.target.value))} /></div>
        <div className="field"><label>Marking scheme (one per line)</label><textarea rows={3} value={(q.marking ?? []).join("\n")} onChange={(e) => set((x) => (x.marking = e.target.value.split("\n")))} /></div>
      </div>
      {(q.type === "long" || q.or_question) && (
        <div className="fields2">
          <div className="field"><label>OR question (optional)</label><textarea rows={2} value={q.or_question ?? ""} onChange={(e) => set((x) => (x.or_question = e.target.value))} /></div>
          <div className="field"><label>Its answer</label><textarea rows={2} value={q.or_answer ?? ""} onChange={(e) => set((x) => (x.or_answer = e.target.value))} /></div>
        </div>
      )}
    </div>
  );
}
