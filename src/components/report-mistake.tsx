"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./client";
import { Icon } from "./icons";
import { plainText } from "./rich";
import { toast } from "./ui";
import { NOTE_MAX, placeWord, REASONS, reportPlaces, type Reason } from "@/lib/mistakes";

const short = (t: string) => {
  const x = plainText(t).replace(/\s+/g, " ").trim();
  return x.length > 60 ? `${x.slice(0, 58).trimEnd()}…` : x;
};

/** The quiet "Report a mistake" button under a lesson, quiz, paper or recap. `at` says which slide or question is on screen. */
export function ReportMistake({ item, company, at }: { item: any; company: string; at: () => number | null }) {
  const [from, setFrom] = useState<{ place: number | null } | null>(null);
  return (
    <>
      <button className="ghost" onClick={() => setFrom({ place: at() })}><Icon name="flag" size={16} />Report a mistake</button>
      {from && <ReportDialog item={item} company={company} start={from.place} onClose={() => setFrom(null)} />}
    </>
  );
}

function ReportDialog({ item, company, start, onClose }: { item: any; company: string; start: number | null; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const places = useMemo(() => reportPlaces(item.kind, item.content, item.language), [item]);
  const [reason, setReason] = useState<Reason | "">("");
  const [place, setPlace] = useState(start && places.some((p) => p.n === start) ? String(start) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const needsNote = reason === "other";
  const word = placeWord(item.kind);

  useEffect(() => { dlg.current?.showModal(); }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !reason || (needsNote && !note.trim())) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/api/items/${item.id}/report`, { body: { reason, place: place ? Number(place) : null, note } });
      toast("Thank you. Your report was sent.");
      dlg.current?.close();
    } catch (x: any) {
      setErr(x.message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dlg} className="dialog report-dlg" aria-labelledby="rep-title" onClose={onClose}>
      <form className="dialog-in" onSubmit={send}>
        <h2 id="rep-title">Report a mistake</h2>
        <fieldset className="reasons">
          <legend>What is wrong?</legend>
          {Object.entries(REASONS).map(([id, label]) => (
            <label key={id}>
              <input type="radio" name="reason" value={id} checked={reason === id} onChange={() => setReason(id as Reason)} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        {places.length > 0 && (
          <div className="field">
            <label htmlFor="rep-place">Where is it?</label>
            <select id="rep-place" value={place} onChange={(e) => setPlace(e.target.value)}>
              <option value="">The whole {item.kind}</option>
              {places.map((p) => <option key={p.n} value={p.n}>{word} {p.n}: {short(p.name)}</option>)}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor="rep-note">{needsNote ? "What is wrong?" : <>What should it say? <span className="muted">(optional)</span></>}</label>
          <textarea id="rep-note" rows={3} maxLength={NOTE_MAX} value={note} required={needsNote} onChange={(e) => setNote(e.target.value)} placeholder="For example: the answer should be 12, not 10." />
        </div>
        <p className="small muted report-to">
          Your report goes to {company} with your name{place ? ` and a copy of this ${word.toLowerCase()}` : item.kind === "recap" ? " and a copy of this recap" : ""}. Please do not write students&apos; names.
        </p>
        {err && <div className="alert" role="alert">{err}</div>}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={() => dlg.current?.close()}>Cancel</button>
          <button disabled={busy || !reason || (needsNote && !note.trim())}>{busy && <span className="spinner" />}Send report</button>
        </div>
      </form>
    </dialog>
  );
}
