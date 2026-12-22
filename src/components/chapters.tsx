"use client";
import { useMemo } from "react";
import { CHAPTER_SESSION } from "@/lib/chapters";
import { chaptersFor, usesNcert } from "@/lib/syllabus";
import { Icon } from "./icons";

export interface Picked { topic: string; book: string }
const SEP = "; ";

/**
 * Pick a chapter from the class's own textbook, or type any topic. Papers can take several chapters.
 * The typed box is always there: other boards and languages have no list.
 */
export function ChapterPicker({ board, grade, subject, value, onChange, multi }: {
  board: string; grade: string; subject: string; value: string; onChange: (p: Picked) => void; multi?: boolean;
}) {
  const books = useMemo(() => chaptersFor(grade, subject), [grade, subject]);
  const chosen = multi ? value.split(SEP).map((x) => x.trim()).filter(Boolean) : [value];
  const count = books.reduce((n, b) => n + b.chapters.length, 0);

  function pick(chapter: string, book: string) {
    if (!multi) return onChange({ topic: value === chapter ? "" : chapter, book });
    const next = chosen.includes(chapter) ? chosen.filter((x) => x !== chapter) : [...chosen, chapter];
    // Keep textbook order, with anything typed by hand at the end.
    const order = books.flatMap((b) => b.chapters);
    next.sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
    const from = books.filter((b) => b.chapters.some((c) => next.includes(c))).map((b) => b.book);
    onChange({ topic: next.join(SEP), book: from.join(", ") });
  }

  return (
    <div className="picker">
      {count > 0 && (
        <>
          <div className="picker-head">
            <span>{usesNcert(board) ? "NCERT" : "NCERT chapters, as a guide"} <span className="muted">{CHAPTER_SESSION}</span></span>
            <span className="muted">{multi ? (chosen.length ? `${chosen.length} chosen` : "Choose one or more") : "Choose a chapter"}</span>
          </div>
          <div className="picker-list">
            {books.map((b) => (
              <fieldset key={b.book}>
                <legend>{b.book}</legend>
                <div className="picker-grid">
                  {b.chapters.map((c, k) => {
                    const on = chosen.includes(c);
                    return (
                      <button type="button" key={k} className={`pick ${on ? "on" : ""}`} aria-pressed={on} onClick={() => pick(c, b.book)}>
                        <span className="pick-n">{on ? <Icon name="check" size={14} strokeWidth={2.6} /> : (b.start ?? 1) + k}</span>
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </>
      )}
      <div className="field">
        <label htmlFor="topic">
          {count === 0 ? "Chapter or topic" : multi ? "Chapters in the paper" : "Your topic"}
          {count > 0 && <span className="muted"> {multi ? "(edit, or add your own separated by ;)" : "(change it, or type any topic)"}</span>}
        </label>
        <input id="topic" className="input-lg" required maxLength={multi ? 900 : 200} value={value}
          placeholder={multi ? "e.g. Heat; Light; Sound" : "e.g. The water cycle, Fractions, The Mughal Empire"}
          onChange={(e) => {
            const t = e.target.value;
            const from = books.find((b) => b.chapters.some((c) => (multi ? t.includes(c) : t === c)));
            onChange({ topic: t, book: from?.book ?? "" });
          }} />
      </div>
    </div>
  );
}
