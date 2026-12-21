"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, fmtDate, Loading, Shell, useMe } from "@/components/client";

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
        <div className="card">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
            <h1 style={{ margin: 0 }}>Library</h1>
            <Link href="/app" className="btn">+ Create new</Link>
          </div>
          <div className="row" style={{ marginBottom: 10 }}>
            <div className="tabs" style={{ minWidth: 300 }}>
              <button className={scope === "mine" ? "on" : ""} onClick={() => setScope("mine")}>Mine</button>
              {me.user.school_id && (
                <button className={scope === "school" ? "on" : ""} onClick={() => setScope("school")}>Shared in my school</button>
              )}
            </div>
            <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: 160 }}>
              <option value="all">All types</option>
              <option value="lesson">Lessons</option>
              <option value="quiz">Quizzes</option>
              <option value="recap">Recaps</option>
            </select>
            <input placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
          </div>
          {items === null ? (
            <div className="spinner dark" />
          ) : shown.length === 0 ? (
            <p className="muted">
              {scope === "school"
                ? "No shared items yet. Open any lesson and tick “Share with my school” so colleagues can use it."
                : "Nothing here yet."}
            </p>
          ) : (
            shown.map((it) => (
              <Link key={it.id} href={`/app/item/${it.id}`} className="lib-item">
                <span className={`pill ${it.kind}`}>{it.kind}</span>
                <span style={{ flex: 1 }}>
                  <span className="t">{it.title}</span><br />
                  <span className="small muted">
                    {it.board} · Class {it.grade} · {it.subject} · {it.language} · {fmtDate(it.created_at)}
                    {scope === "school" && it.author ? ` · by ${it.author}` : ""}
                  </span>
                </span>
                {it.shared && <span className="pill">shared</span>}
                {it.test_mode && <span className="pill test">test</span>}
              </Link>
            ))
          )}
        </div>
      </div>
    </Shell>
  );
}
