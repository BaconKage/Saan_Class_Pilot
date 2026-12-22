"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, fmtDate, Loading, Shell, useMe } from "@/components/client";
import { Icon } from "@/components/icons";
import { plainText, Rich } from "@/components/rich";
import { className, type Concept, groupByClass, LEVEL, level, MIN_ANSWERS, share } from "@/lib/progress";

const PERIODS = [[30, "Last 30 days"], [90, "Last 3 months"], [365, "This year"]] as const;

export default function Progress() {
  const { me } = useMe();
  const [days, setDays] = useState(90);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [cls, setCls] = useState("");

  useEffect(() => {
    if (!me?.user) return;
    setErr("");
    api(`/api/progress?days=${days}`).then(setD).catch((e) => setErr(e.message));
  }, [me?.user, days]);

  const groups = useMemo(() => groupByClass(d?.concepts ?? []), [d]);
  if (!me?.user) return <Loading />;
  const classes = [...new Map(groups.map((g) => [className(g), g])).keys()];
  const shown = groups.filter((g) => !cls || className(g) === cls);
  const weak = shown.flatMap((g) => g.list).filter((c) => level(c) === "weak").length;
  const runs = (d?.runs ?? []).filter((r: any) => !cls || className(r) === cls);
  const isLead = me.user.role !== "teacher";

  return (
    <Shell me={me}>
      <div className="page stack">
        <div className="page-head">
          <div>
            <p className="eyebrow">From your live quizzes</p>
            <h1 className="display">Class progress</h1>
          </div>
          {isLead && <Link href="/app/report" className="btn secondary"><Icon name="chart" size={17} />Monthly report</Link>}
        </div>

        <div className="row lib-filters noprint">
          <div className="tabs">
            {PERIODS.map(([n, l]) => <button key={n} className={days === n ? "on" : ""} onClick={() => setDays(n)}>{l}</button>)}
          </div>
          {classes.length > 1 && (
            <select aria-label="Class" value={cls} onChange={(e) => setCls(e.target.value)} style={{ width: 170 }}>
              <option value="">All classes</option>
              {classes.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
        </div>

        {err ? <div className="alert">{err}</div> : !d ? <div className="spinner dark" /> : groups.length === 0 ? (
          <div className="card empty-card">
            <span className="kind-dot big quiz"><Icon name="progress" size={26} /></span>
            <h2>Nothing to show yet</h2>
            <p className="muted">Run a live quiz with your class. When it ends, this page shows which ideas they understood and which need teaching again.</p>
            <Link href="/app?kind=quiz" className="btn"><Icon name="plus" size={17} />Make a quiz</Link>
          </div>
        ) : (
          <>
            <p className="lede">
              {weak === 0 ? "No idea is below half right. " : <><b>{weak} idea{weak > 1 ? "s" : ""}</b> had fewer than half the answers right. </>}
              <span className="muted">Counts are for the whole class. No student is named or tracked.</span>
            </p>
            {shown.map((g) => (
              <section key={g.key} className="card prog">
                <h2>{className(g)} <span className="muted">{g.subject}</span></h2>
                <div className="prog-list">
                  {g.list.map((c) => <Row key={`${c.topic}|${c.concept}`} c={c} lesson={me.user!.role !== "school_admin"} />)}
                </div>
              </section>
            ))}

            {runs.length > 0 && (
              <section className="card">
                <h2>Quizzes run</h2>
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead><tr><th>Date</th><th>Quiz</th><th>Class</th><th>Students joined</th><th>Right answers</th>{d.scope === "school" && <th>Teacher</th>}</tr></thead>
                    <tbody>
                      {runs.map((r: any) => (
                        <tr key={r.id}>
                          <td>{fmtDate(r.created_at)}</td>
                          <td>{r.item_id ? <Link href={`/app/item/${r.item_id}`}><Rich text={r.title} /></Link> : <Rich text={r.title} />}</td>
                          <td>{className(r)}, {r.subject}</td>
                          <td className="num">{r.players}</td>
                          <td className="num">{r.answered ? `${Math.round((100 * r.correct) / r.answered)}%` : "—"}</td>
                          {d.scope === "school" && <td>{r.teacher ?? "—"}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

function Row({ c, lesson }: { c: Concept; lesson: boolean }) {
  const lv = level(c);
  const pct = Math.round(share(c) * 100);
  const link = `/app?${new URLSearchParams({
    kind: "lesson", grade: c.grade, subject: c.subject, topic: plainText(c.topic || c.concept).slice(0, 200),
    notes: `Revision lesson. The class found this hard: ${plainText(c.concept)}. Explain it a new way, with practice.`,
  })}`;
  return (
    <div className={`prog-row lv-${lv}`} title={`${c.correct} of ${c.answered} answers right`}>
      <div className="prog-name">
        <b><Rich text={c.concept} /></b>
        {c.topic && plainText(c.topic) !== plainText(c.concept) && <span className="small muted"><Rich text={c.topic} /></span>}
      </div>
      <div className="prog-meter" role="img" aria-label={`${pct}% right`}><i style={{ width: `${pct}%` }} /></div>
      <div className="prog-pct"><b>{pct}%</b><span className="small muted">{c.correct} of {c.answered}</span></div>
      <span className={`lv ${lv}`} title={lv === "few" ? `Needs at least ${MIN_ANSWERS} answers` : undefined}><Icon name={LEVEL[lv].icon} size={14} strokeWidth={2.2} />{LEVEL[lv].label}</span>
      <span className="prog-act">{lesson && (lv === "weak" || lv === "revise") && <Link href={link} className="linkish">Make a revision lesson</Link>}</span>
    </div>
  );
}
