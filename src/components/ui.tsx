"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/* In-app dialogs and messages, used in place of the browser's own pop-ups. <UiHost /> sits in the root layout. */
interface Ask {
  title: string;
  body?: ReactNode;
  action: string;
  danger?: boolean;
  /** For permanent deletions: the button stays off until this word is typed. */
  typeToConfirm?: string;
}
interface Toast { id: number; text: string; kind: "good" | "bad" }

let showAsk: ((a: Ask, done: (ok: boolean) => void) => void) | null = null;
let showToast: ((t: Toast) => void) | null = null;
let n = 0;

/** Ask before an action. Resolves true only when the person presses the action button. */
export function ask(a: Ask): Promise<boolean> {
  return new Promise((done) => (showAsk ? showAsk(a, done) : done(false)));
}
export function toast(text: string, kind: Toast["kind"] = "good") {
  showToast?.({ id: ++n, text, kind });
}

/** A small drop-down of actions. Closes on a choice, a click elsewhere, or Esc. */
export function Menu({ label, busy, children }: { label: ReactNode; busy?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) ref.current?.removeAttribute("open");
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  return (
    <details className="menu" ref={ref}>
      <summary className="btn secondary" aria-disabled={busy} onClick={(e) => { if (busy) e.preventDefault(); }}>{label}<Icon name="chevron-down" size={15} /></summary>
      <div className="menu-list" onClick={() => ref.current?.removeAttribute("open")}>{children}</div>
    </details>
  );
}

export function UiHost() {
  const [cur, setCur] = useState<{ a: Ask; done: (ok: boolean) => void } | null>(null);
  const [typed, setTyped] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dlg = useRef<HTMLDialogElement>(null);
  const answer = useRef(false);

  useEffect(() => {
    showAsk = (a, done) => { answer.current = false; setTyped(""); setCur({ a, done }); };
    showToast = (t) => {
      setToasts((x) => [...x.slice(-2), t]);
      setTimeout(() => setToasts((x) => x.filter((y) => y.id !== t.id)), t.kind === "bad" ? 7000 : 3500);
    };
    return () => { showAsk = null; showToast = null; };
  }, []);
  useEffect(() => {
    if (cur) dlg.current?.showModal();
  }, [cur]);

  const a = cur?.a;
  const locked = Boolean(a?.typeToConfirm && typed.trim() !== a.typeToConfirm);
  return (
    <>
      {cur && a && (
        <dialog
          ref={dlg} className="dialog" aria-labelledby="dlg-title"
          onClose={() => { cur.done(answer.current); setCur(null); }}
          onClick={(e) => { if (e.target === e.currentTarget) dlg.current?.close(); }}
        >
          <form
            method="dialog" className="dialog-in"
            onSubmit={(e) => { e.preventDefault(); if (locked) return; answer.current = true; dlg.current?.close(); }}
          >
            <h2 id="dlg-title">{a.title}</h2>
            {a.body && <div className="dialog-body">{a.body}</div>}
            {a.typeToConfirm && (
              <div className="field">
                <label htmlFor="dlg-type">Type <b className="mono">{a.typeToConfirm}</b> to confirm</label>
                <input id="dlg-type" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoFocus />
              </div>
            )}
            <div className="dialog-actions">
              <button type="button" className="secondary" onClick={() => dlg.current?.close()} autoFocus={a.danger && !a.typeToConfirm}>Cancel</button>
              <button className={a.danger ? "danger solid" : ""} disabled={locked}>{a.action}</button>
            </div>
          </form>
        </dialog>
      )}
      <div className="toasts noprint" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}><Icon name={t.kind === "bad" ? "alert" : "check"} size={17} strokeWidth={2} />{t.text}</div>
        ))}
      </div>
    </>
  );
}
