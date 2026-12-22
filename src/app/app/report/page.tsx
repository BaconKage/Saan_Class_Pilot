"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Loading, Shell, useMe } from "@/components/client";
import { Icon } from "@/components/icons";
import { Rich } from "@/components/rich";
import { className, groupByClass, level, share } from "@/lib/progress";

const KIND: Record<string, [string, string]> = { lesson: ["lesson", "lessons"], quiz: ["quiz", "quizzes"], paper: ["question paper", "question papers"], recap: ["class recap", "class recaps"] };
const monthName = (m: string) => new Date(`${m}-15T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

/** A one-page monthly report for the principal: who uses ClassPilot, for what, and what students find hard. */
export default function Report() {
  const { me } = useMe();
  const [months] = useState(() => lastMonths(12));
  const [month, setMonth] = useState(months[0]);
  const [schools, setSchools] = useState<any[]>([]);
  const [school, setSchool] = useState<number | null>(null);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const role = me?.user?.role;

  useEffect(() => {
    if (!me?.user) return;
    const q = Number(new URLSearchParams(window.location.search).get("school"));
    if (me.user.school_id) return setSchool(me.user.school_id);
    if (role === "teacher") return setErr("This report is for principals.");
    api("/api/admin/overview").then((r) => {
      setSchools(r.schools);
      setSchool(r.schools.some((s: any) => s.id === q) ? q : r.schools[0]?.id ?? null);
      if (!r.schools.length) setErr("No schools yet.");
    }).catch((e) => setErr(e.message));
  }, [me?.user, role]);
  useEffect(() => {
    if (!school) return;
    setD(null);
    setErr("");
    api(`/api/report?school=${school}&month=${month}`).then(setD).catch((e) => setErr(e.message));
  }, [school, month]);

  if (!me?.user) return <Loading />;
  const total = (d?.byKind ?? []).reduce((n: number, x: any) => n + x.n, 0);
  const active = (d?.teachers ?? []).filter((t: any) => t.lessons + t.quizzes + t.papers + t.recaps + t.live > 0).length;
  const hard = groupByClass(d?.concepts ?? []).flatMap((g) => g.list).filter((c) => level(c) === "weak" || level(c) === "revise").sort((a, b) => share(a) - share(b)).slice(0, 8);
  const maxSubj = Math.max(1, ...(d?.bySubject ?? []).map((x: any) => x.n));

  return (
    <Shell me={me}>
      <div className="page report">
        <div className="page-head noprint">
          <div><p className="eyebrow">For the principal</p><h1 className="display">Monthly report</h1></div>
          <div className="row">
            {schools.length > 1 && (
              <select aria-label="School" value={school ?? ""} onChange={(e) => setSchool(Number(e.target.value))} style={{ width: 220 }}>
                {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
            <select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: 180 }}>
              {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
            <button className="secondary" onClick={() => window.print()}><Icon name="print" size={17} />Print or save as PDF</button>
          </div>
        </div>

        {err ? <div className="alert">{err}</div> : !d ? <div className="spinner dark" /> : (
          <article className="report-sheet stack">
            <header className="report-head">
              <div><h2>{d.school.name}</h2><p className="muted">{me.brand?.app_name ?? "ClassPilot"} report, {monthName(d.month)}</p></div>
            </header>
            <div className="stat-row">
              <Tile label="Teachers using it" value={`${active} of ${d.teachers.length}`} />
              <Tile label="Made with AI" value={total} sub={d.byKind.map((x: any) => `${x.n} ${KIND[x.kind]?.[x.n === 1 ? 0 : 1] ?? x.kind}`).join(", ") || undefined} />
              <Tile label="Live quizzes" value={d.runs.runs} />
              <Tile label="Student entries" value={d.runs.players} sub="Joins across all quizzes" />
            </div>

            {total > 0 && (
              <div className="report-cols">
                <section className="card">
                  <h3>Use through the month</h3>
                  <Days month={d.month} rows={d.byDay} />
                </section>
                <section className="card">
                  <h3>By subject</h3>
                  <div className="subj">
                    {d.bySubject.map((x: any) => (
                      <div key={x.subject} title={`${x.subject}: ${x.n}`}><span>{x.subject}</span><div className="prog-meter"><i style={{ width: `${(100 * x.n) / maxSubj}%` }} /></div><b className="num">{x.n}</b></div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            <section className="card">
              <h3>What students found hard</h3>
              {hard.length === 0 ? (
                <p className="muted">{d.runs.runs === 0 ? "No live quizzes were run this month. Quizzes show which ideas a class needs again." : "No idea was below three quarters right this month."}</p>
              ) : (
                <table>
                  <thead><tr><th>Idea</th><th>Class</th><th>Subject</th><th>Right answers</th></tr></thead>
                  <tbody>{hard.map((c, k) => (
                    <tr key={k}><td><Rich text={c.concept} /></td><td>{className(c)}</td><td>{c.subject}</td><td className="num"><b>{Math.round(share(c) * 100)}%</b> <span className="muted">({c.correct} of {c.answered})</span></td></tr>
                  ))}</tbody>
                </table>
              )}
            </section>

            <section className="card">
              <h3>Teachers</h3>
              {d.teachers.length === 0 ? <p className="muted">No one has joined yet. <Link href="/admin">Invite teachers</Link>.</p> : (
                <table>
                  <thead><tr><th>Name</th><th>Lessons</th><th>Quizzes</th><th>Papers</th><th>Recaps</th><th>Live quizzes run</th></tr></thead>
                  <tbody>{d.teachers.map((t: any) => (
                    <tr key={t.id}><td>{t.name}{t.role === "school_admin" && <span className="muted"> (Principal)</span>}</td>
                      {[t.lessons, t.quizzes, t.papers, t.recaps, t.live].map((n: number, k: number) => <td key={k} className="num">{n || <span className="muted">0</span>}</td>)}</tr>
                  ))}</tbody>
                </table>
              )}
            </section>
            <p className="small muted">Counts what was generated in this school&apos;s account during the month. Quiz results are class totals; student names are never kept.</p>
          </article>
        )}
      </div>
    </Shell>
  );
}

function Tile({ label, value, sub }: { label: string; value: any; sub?: string }) {
  return <div className="card stat"><div className="stat-label">{label}</div><div className="stat-value">{value}</div>{sub && <div className="small muted">{sub}</div>}</div>;
}

/** One thin bar per day of the month. */
function Days({ month, rows }: { month: string; rows: { day: number; n: number }[] }) {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const by = new Map(rows.map((r) => [r.day, r.n]));
  const max = Math.max(1, ...rows.map((r) => r.n));
  const [hover, setHover] = useState<number | null>(null);
  const at = hover ?? null;
  const label = new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short" });
  return (
    <div className="days">
      <div className="days-tip small">{at ? <><b>{by.get(at) ?? 0}</b> made on {at} {label}</> : <span className="muted">Busiest day: {max} made</span>}</div>
      <div className="days-plot" role="img" aria-label={`Items made per day in ${month}: ${rows.map((r) => `${r.day}: ${r.n}`).join(", ")}`}>
        {Array.from({ length: count }, (_, k) => (
          <div key={k} className={`day ${at === k + 1 ? "on" : ""}`} onMouseEnter={() => setHover(k + 1)} onMouseLeave={() => setHover(null)}>
            <i style={{ height: `${(100 * (by.get(k + 1) ?? 0)) / max}%` }} />
          </div>
        ))}
      </div>
      <div className="days-axis small muted">{[1, 8, 15, 22, count].map((n) => <span key={n} style={{ left: `${((n - 0.5) / count) * 100}%` }}>{n}</span>)}</div>
    </div>
  );
}
