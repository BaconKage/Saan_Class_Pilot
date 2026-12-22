"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, fmtDate, Loading, Shell, useMe } from "@/components/client";
import { Rich } from "@/components/rich";
import { Icon } from "@/components/icons";

export default function Library() {
  const { me } = useMe();
  const [scope, setScope] = useState<"mine" | "school">("mine");
  const [kind, setKind] = useState("all");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<any[] | null>(null);

  useEffect(() => {
    if (!me?.user) return;
    setItems(null);
    api(`/api/items?scope=${scope}`).then((d) => setItems(d.items)).catch(() => setItems([]));
  }, [me?.user, scope]);

  if (!me?.user) return <Loading />;
  const s = search.trim().toLowerCase();
  const shown = (items ?? []).filter(
    (it) =>
      (kind === "all" || it.kind === kind) &&
      (!s || `${it.title} ${it.topic} ${it.subject} ${it.author}`.toLowerCase().includes(s)),
  );

  return (
    <Shell me={me}>
      <div className="page">
        <div className="stack">
          <div className="page-head">
            <div>
              <p className="eyebrow">Everything you have made</p>
              <h1 className="display">Library</h1>
            </div>
            <Link href="/app" className="btn"><Icon name="plus" size={17} />Create new</Link>
          </div>
          <div className="row lib-filters">
            <div className="tabs">
              <button className={scope === "mine" ? "on" : ""} onClick={() => setScope("mine")}>Mine</button>
              {me.user.school_id && (
                <button className={scope === "school" ? "on" : ""} onClick={() => setScope("school")}>Shared in my school</button>
              )}
            </div>
            <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: 160 }}>
              <option value="all">All types</option>
              <option value="lesson">Lessons</option>
              <option value="quiz">Quizzes</option>
              <option value="paper">Question papers</option>
              <option value="recap">Recaps</option>
            </select>
            <label className="search"><Icon name="search" size={17} /><input placeholder="Search by title, topic or subject" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          </div>
          {items === null ? (
            <div className="spinner dark" />
          ) : shown.length === 0 ? (
            <p className="muted empty">
              {scope === "school"
                ? "No shared items yet. Open any lesson and tick “Share with my school” so colleagues can use it."
                : "Nothing here yet."}
            </p>
          ) : (
            <div className="lib-grid">
              {shown.map((it) => (
                <Link key={it.id} href={`/app/item/${it.id}`} className={`lib-card ${it.kind}`}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span className={`kind-dot ${it.kind}`}><Icon name={it.kind} size={18} /></span>
                    <span className="row" style={{ gap: 4 }}>
                      {it.shared && <span className="pill">shared</span>}
                      {it.test_mode && <span className="pill test">test</span>}
                    </span>
                  </div>
                  <Rich className="t" text={it.title} />
                  <span className="small muted">
                    {it.kind === "lesson" ? "Lesson" : it.kind === "quiz" ? "Quiz" : it.kind === "paper" ? "Question paper" : "Recap"} · Class {it.grade} · {it.subject}
                  </span>
                  <span className="small muted">
                    {it.board} · {it.language} · {fmtDate(it.created_at)}
                    {scope === "school" && it.author ? ` · by ${it.author}` : ""}
                  </span>
                  <span className="lib-open">Open<Icon name="arrow-up-right" size={15} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
