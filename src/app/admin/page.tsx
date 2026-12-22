"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, fmtDate, fmtDateTime, Loading, Shell, useMe } from "@/components/client";
import { Icon } from "@/components/icons";
import { Rich } from "@/components/rich";
import { ask, toast } from "@/components/ui";
import { placeWord, REASONS, type Reason } from "@/lib/mistakes";

export default function Admin() {
  const { me } = useMe();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    api("/api/admin/overview").then(setD).catch((e) => setErr(e.message));
  }, []);
  useEffect(() => {
    if (me?.user) load();
  }, [me?.user, load]);

  if (!me?.user) return <Loading />;
  if (err) return <Shell me={me}><div className="page"><div className="alert">{err}</div></div></Shell>;
  if (!d) return <Shell me={me}><Loading /></Shell>;

  const role = d.role as string;
  const staff = role !== "school_admin";
  const totals = d.schools.reduce(
    (a: any, s: any) => ({ users: a.users + s.user_count, gens: a.gens + s.gens_30d, cost: a.cost + s.cost_30d_usd }),
    { users: 0, gens: 0, cost: 0 },
  );
  const openSchool = role === "school_admin" ? d.schools[0]?.id : open;

  return (
    <Shell me={me}>
      <div className="page stack">
        <div><p className="eyebrow">Administration</p><h1 className="display">{role === "school_admin" ? "My school" : role === "partner_admin" ? "Partner admin" : "SAAN admin"}</h1></div>
        {notice && (
          <div className="alert good row" style={{ justifyContent: "space-between" }}>
            <span>{notice}</span>
            <button className="ghost" onClick={() => setNotice(null)}>Dismiss</button>
          </div>
        )}

        {staff && (
          <div className="stat-row">
            <Stat label="Schools" value={d.schools.length} />
            <Stat label="People with accounts" value={totals.users} />
            <Stat label="AI generations, 30 days" value={totals.gens + d.staff.gens} sub={d.staff.gens ? `${d.staff.gens} by SAAN staff` : undefined} />
            <Stat label="Est. AI cost, 30 days" value={`$${(totals.cost + d.staff.cost_usd).toFixed(2)}`} sub={d.staff.gens ? `$${d.staff.cost_usd.toFixed(2)} by SAAN staff` : undefined} />
            <Stat label="AI" value={d.ai.configured ? "On" : "Test mode"} sub={d.ai.model} />
          </div>
        )}

        {staff && (
          <div className="card">
            <h2>Schools</h2>
            {d.schools.length === 0 ? (
              <p className="muted">No schools yet. Add your first pilot school below.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>School</th><th>Join code</th><th>Pilot ends</th><th>Status</th><th>People</th>
                      <th>Today</th><th>30 days</th><th>Active teachers (7d)</th><th>Est. cost</th><th />
                    </tr>
                  </thead>
                  <tbody>
                    {d.schools.map((s: any) => (
                      <tr key={s.id} style={openSchool === s.id ? { background: "#f4f8f8" } : undefined}>
                        <td><b>{s.name}</b><div className="small muted">{[s.city, s.board, s.partner_name].filter(Boolean).join(" · ")}</div></td>
                        <td><span className="code">{s.join_code}</span></td>
                        <td>{s.pilot_ends ? fmtDate(s.pilot_ends) : "—"}</td>
                        <td>{s.blocked ? <span className="pill" style={{ color: "var(--bad)" }}>{s.status === "paused" ? "paused" : "expired"}</span> : <span className="pill" style={{ color: "var(--ok)" }}>active</span>}</td>
                        <td>{s.user_count}</td>
                        <td>{s.gens_today} / {s.effective_limit}</td>
                        <td>{s.gens_30d}</td>
                        <td>{s.active_teachers_7d}</td>
                        <td>${s.cost_30d_usd.toFixed(2)}</td>
                        <td><button className="secondary" onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? "Close" : "Manage"}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {openSchool && (
          <SchoolPanel
            key={openSchool}
            school={d.schools.find((s: any) => s.id === openSchool)}
            role={role}
            partners={d.partners}
            defaultLimit={d.defaultLimit}
            onChange={load}
            onNotice={setNotice}
          />
        )}

        {staff && <Reports canOpen={role === "saan_admin"} />}
        {staff && <AddSchool role={role} partners={d.partners} onDone={(s) => { load(); setOpen(s.id); setNotice(`Added ${s.name}. Teachers join with code ${s.join_code}.`); }} />}
        {role === "saan_admin" && <Partners partners={d.partners} onChange={load} onNotice={setNotice} />}

        <div className="card">
          <h2>Recent AI activity</h2>
          {d.recent.length === 0 ? <p className="muted">Nothing yet.</p> : (
            <table>
              <thead><tr><th>When</th><th>Teacher</th><th>School</th><th>Type</th><th>Time taken</th></tr></thead>
              <tbody>
                {d.recent.map((r: any, k: number) => (
                  <tr key={k}><td>{fmtDateTime(r.created_at)}</td><td>{r.teacher ?? "—"}</td><td>{r.school ?? "SAAN staff"}</td><td><span className={`pill ${r.kind}`}>{r.kind}</span></td><td>{r.seconds ? `${Math.round(r.seconds)}s` : ""}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Stat({ label, value, sub }: { label: string; value: any; sub?: string }) {
  return (
    <div className="card stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="small muted">{sub}</div>}
    </div>
  );
}

/** Mistakes teachers reported. A partner reads the copied text; only SAAN can open a teacher's item. */
function Reports({ canOpen }: { canOpen: boolean }) {
  const [done, setDone] = useState(false);
  const [d, setD] = useState<{ reports: any[]; open: number } | null>(null);
  const [all, setAll] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    api(`/api/admin/reports${done ? "?done=1" : ""}`).then((x) => { setD(x); setErr(""); }).catch((e) => setErr(e.message));
  }, [done]);
  useEffect(load, [load]);

  async function mark(r: any) {
    try {
      // From the report itself, so a tap while the other list is loading still does what its button says.
      await api(`/api/admin/reports/${r.id}`, { method: "PATCH", body: { done: !r.done_at } });
      load();
    } catch (e: any) { toast(e.message, "bad"); }
  }

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <h2 style={{ margin: 0 }}>Mistakes reported by teachers</h2>
        <div className="seg">
          <button className={done ? "" : "on"} aria-pressed={!done} onClick={() => setDone(false)}>Open{d ? ` (${d.open})` : ""}</button>
          <button className={done ? "on" : ""} aria-pressed={done} onClick={() => setDone(true)}>Done</button>
        </div>
      </div>
      {err && <div className="alert">{err}</div>}
      {d && d.reports.length === 0 && <p className="muted">{done ? "No reports are marked as done yet." : "No open reports. Teachers can send one from any lesson, quiz, paper or recap."}</p>}
      {d?.reports.slice(0, all ? undefined : 5).map((r) => (
        <article key={r.id} className="mistake">
          <div className="mistake-main">
            <div className="mistake-head">
              <span className="pill">{REASONS[r.reason as Reason] ?? r.reason}</span>
              <b>{r.item_id && canOpen ? <Link href={`/app/item/${r.item_id}`}><Rich text={r.title} /></Link> : <Rich text={r.title} />}</b>
            </div>
            {r.note && <p className="mistake-note">{r.note}</p>}
            <div className="small muted">
              {[
                `${r.kind[0].toUpperCase()}${r.kind.slice(1)}${r.place ? `, ${placeWord(r.kind).toLowerCase()} ${r.place}` : ""}`,
                `Class ${r.grade}`, r.subject, r.board, r.language,
              ].filter(Boolean).join(" · ")}
            </div>
            <div className="small muted">
              {[r.teacher ?? "Account removed", r.school ?? "SAAN staff", fmtDateTime(r.created_at), !r.item_id && "item deleted"].filter(Boolean).join(" · ")}
            </div>
            {r.excerpt && (
              <details className="mistake-text">
                <summary>Show the reported text</summary>
                <div>{String(r.excerpt).split("\n").map((l, k) => <p key={k}><Rich text={l} /></p>)}</div>
              </details>
            )}
          </div>
          <button className="secondary" onClick={() => mark(r)}>{r.done_at ? "Open again" : "Mark as done"}</button>
        </article>
      ))}
      {!all && d && d.reports.length > 5 && <button className="linkish" onClick={() => setAll(true)}>Show {d.reports.length - 5} more</button>}
    </div>
  );
}

function SchoolPanel({ school, role, partners, defaultLimit, onChange, onNotice }: any) {
  const [users, setUsers] = useState<any[] | null>(null);
  const [nu, setNu] = useState({ role: "teacher", name: "", email: "" });
  const [pilot, setPilot] = useState(school?.pilot_ends ? String(school.pilot_ends).slice(0, 10) : "");
  const [limit, setLimit] = useState(school?.daily_limit ?? "");
  const [err, setErr] = useState("");
  const staff = role !== "school_admin";
  const loadUsers = useCallback(() => {
    if (school) api(`/api/admin/schools/${school.id}`).then((r) => setUsers(r.users)).catch((e) => setErr(e.message));
  }, [school]);
  useEffect(loadUsers, [loadUsers]);
  if (!school) return null;

  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/join?code=${school.join_code}` : "";
  async function patch(body: any) {
    setErr("");
    try { await api(`/api/admin/schools/${school.id}`, { method: "PATCH", body }); onChange(); } catch (e: any) { setErr(e.message); }
  }
  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const r = await api("/api/admin/users", { body: { ...nu, school_id: school.id } });
      onNotice(`Account created for ${r.user.name} (${r.user.email}). Temporary password: ${r.temp_password}. Share it privately; they can change it under My account.`);
      setNu({ role: "teacher", name: "", email: "" });
      loadUsers();
      onChange();
    } catch (e: any) { setErr(e.message); }
  }
  async function reset(u: any) {
    if (!(await ask({ title: `Reset the password for ${u.name}?`, body: "Their current password stops working and they are signed out everywhere. You get a temporary password to give them.", action: "Reset password" }))) return;
    try {
      const r = await api(`/api/admin/users/${u.id}`, { method: "PATCH" });
      onNotice(`New temporary password for ${u.name}: ${r.temp_password}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) { toast(e.message, "bad"); }
  }
  async function removeUser(u: any) {
    if (!(await ask({ title: `Remove ${u.name}'s account?`, body: "They can no longer sign in. Lessons they shared stay in the school library.", action: "Remove", danger: true }))) return;
    try { await api(`/api/admin/users/${u.id}`, { method: "DELETE" }); loadUsers(); onChange(); toast(`${u.name}'s account was removed.`); } catch (e: any) { toast(e.message, "bad"); }
  }

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>{school.name}</h2>
        {school.blocked && <span className="alert" style={{ padding: "4px 10px" }}>{school.blocked}</span>}
        <Link href={`/app/report?school=${school.id}`} className="btn secondary"><Icon name="chart" size={17} />Monthly report</Link>
      </div>
      {err && <div className="alert">{err}</div>}

      <div className="card" style={{ background: "#f7faf9" }}>
        <h3>Invite teachers</h3>
        <p style={{ margin: "4px 0" }}>
          School code: <span className="code" style={{ fontSize: "1.2rem" }}>{school.join_code}</span>
        </p>
        <p className="small muted" style={{ margin: "4px 0 10px" }}>
          Send teachers this link. They create their own account in under a minute:
        </p>
        <div className="row">
          <input readOnly value={inviteUrl} style={{ flex: 1, minWidth: 260 }} onFocus={(e) => e.target.select()} />
          <button className="secondary" onClick={() => navigator.clipboard.writeText(inviteUrl).then(() => toast("Link copied."), () => toast("Could not copy. Select the link and copy it.", "bad"))}>Copy link</button>
          <a className="btn secondary" target="_blank" rel="noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(`Join ${school.name} on ClassPilot to create AI lessons and quizzes for your class: ${inviteUrl}`)}`}>
            Share on WhatsApp
          </a>
          <button className="ghost" onClick={async () => (await ask({ title: "Make a new school code?", body: "The old code and link stop working for new sign-ups. Teachers who already joined are not affected.", action: "Make new code" })) && patch({ new_code: true })}>New code</button>
        </div>
      </div>

      {staff && (
        <div className="row">
          <div className="field" style={{ width: 200 }}>
            <label>Pilot ends</label>
            <input type="date" value={pilot} onChange={(e) => setPilot(e.target.value)} />
          </div>
          <div className="field" style={{ width: 200, marginTop: 0 }}>
            <label>Daily AI limit</label>
            <input type="number" min={1} placeholder={`${defaultLimit} (default)`} value={limit} onChange={(e) => setLimit(e.target.value)} />
          </div>
          {role === "saan_admin" && (
            <div className="field" style={{ width: 220, marginTop: 0 }}>
              <label>Partner (branding)</label>
              <select defaultValue={school.partner_id ?? ""} onChange={(e) => patch({ partner_id: e.target.value || null })}>
                <option value="">SAAN (default)</option>
                {partners.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <button style={{ alignSelf: "flex-end" }} onClick={() => patch({ pilot_ends: pilot || null, daily_limit: limit || null })}>Save</button>
          <div className="spacer" style={{ flex: 1 }} />
          {school.status === "paused" ? (
            <button className="secondary" style={{ alignSelf: "flex-end" }} onClick={() => patch({ status: "active" })}>Resume school</button>
          ) : (
            <button className="danger" style={{ alignSelf: "flex-end" }} onClick={async () => (await ask({ title: `Pause ${school.name}?`, body: "Teachers can still sign in and use what they made, but cannot make anything new.", action: "Pause school" })) && patch({ status: "paused" })}>Pause school</button>
          )}
          {role === "saan_admin" && (
            <button className="danger" style={{ alignSelf: "flex-end" }}
              onClick={async () => {
                if (!(await ask({ title: `Delete ${school.name}?`, body: "This deletes the school, all its accounts and all its lessons for good. It cannot be undone.", action: "Delete school", danger: true, typeToConfirm: "DELETE" }))) return;
                try { await api(`/api/admin/schools/${school.id}`, { method: "DELETE" }); onChange(); toast(`${school.name} was deleted.`); } catch (e: any) { toast(e.message, "bad"); }
              }}>
              Delete
            </button>
          )}
        </div>
      )}

      <h3>People</h3>
      {users === null ? <div className="spinner dark" /> : users.length === 0 ? (
        <p className="muted">No one has joined yet. Share the invite link above.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Last sign-in</th><th>Items</th><th>Last generated</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b><div className="small muted">{u.email}</div></td>
                  <td>{u.role === "school_admin" ? "Principal" : "Teacher"}</td>
                  <td>{fmtDate(u.created_at)}</td>
                  <td>{u.last_login ? fmtDateTime(u.last_login) : "—"}</td>
                  <td>{u.items}</td>
                  <td>{u.last_generated ? fmtDateTime(u.last_generated) : "—"}</td>
                  <td><div className="row" style={{ flexWrap: "nowrap" }}>
                    {(staff || u.role === "teacher") && <button className="ghost" onClick={() => reset(u)}>Reset password</button>}
                    {(staff || u.role === "teacher") && <button className="ghost" onClick={() => removeUser(u)}>Remove</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className="row" onSubmit={addUser} style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ width: 160 }}>
          <label>Add a person</label>
          <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })} disabled={!staff}>
            <option value="teacher">Teacher</option>
            {staff && <option value="school_admin">Principal / admin</option>}
          </select>
        </div>
        <div className="field" style={{ flex: 1, minWidth: 160, marginTop: 0 }}>
          <label>Name</label>
          <input value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} required />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 200, marginTop: 0 }}>
          <label>Email</label>
          <input type="email" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} required />
        </div>
        <button>Create account</button>
      </form>
      <p className="small muted" style={{ marginTop: 0 }}>Creates the account with a temporary password for you to hand over. Teachers can also join on their own with the invite link.</p>
    </div>
  );
}

function AddSchool({ role, partners, onDone }: { role: string; partners: any[]; onDone: (s: any) => void }) {
  const in60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  const [f, setF] = useState({ name: "", city: "", board: "CBSE", pilot_ends: in60, daily_limit: "", partner_id: "" });
  const [err, setErr] = useState("");
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const r = await api("/api/admin/schools", { body: f });
      onDone(r.school);
      setF({ ...f, name: "", city: "" });
    } catch (e: any) { setErr(e.message); }
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Add a pilot school</h2>
      {err && <div className="alert" style={{ marginBottom: 10 }}>{err}</div>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ flex: 2, minWidth: 220 }}><label>School name</label><input value={f.name} onChange={set("name")} required /></div>
        <div className="field" style={{ flex: 1, minWidth: 140, marginTop: 0 }}><label>City</label><input value={f.city} onChange={set("city")} /></div>
        <div className="field" style={{ width: 150, marginTop: 0 }}><label>Board</label><input value={f.board} onChange={set("board")} /></div>
        <div className="field" style={{ width: 170, marginTop: 0 }}><label>Pilot ends</label><input type="date" value={f.pilot_ends} onChange={set("pilot_ends")} /></div>
        <div className="field" style={{ width: 130, marginTop: 0 }}><label>Daily AI limit</label><input type="number" min={1} placeholder="default" value={f.daily_limit} onChange={set("daily_limit")} /></div>
        {role === "saan_admin" && partners.length > 0 && (
          <div className="field" style={{ width: 180, marginTop: 0 }}>
            <label>Partner</label>
            <select value={f.partner_id} onChange={set("partner_id")}>
              <option value="">SAAN (default)</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        )}
        <button>Add school</button>
      </div>
    </form>
  );
}

function Partners({ partners, onChange, onNotice }: { partners: any[]; onChange: () => void; onNotice: (s: string) => void }) {
  const blank = { id: 0, name: "", app_name: "", brand_color: "#1d4ed8", logo_url: "", domain: "" };
  const [f, setF] = useState<any>(blank);
  const [pa, setPa] = useState({ partner_id: "", name: "", email: "" });
  const [err, setErr] = useState("");
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      if (f.id) await api(`/api/admin/partners/${f.id}`, { method: "PATCH", body: f });
      else await api("/api/admin/partners", { body: f });
      setF(blank);
      onChange();
    } catch (e: any) { setErr(e.message); }
  }
  async function addPartnerAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const r = await api("/api/admin/users", { body: { ...pa, role: "partner_admin" } });
      onNotice(`Partner admin ${r.user.name} created. Temporary password: ${r.temp_password}`);
      setPa({ partner_id: "", name: "", email: "" });
    } catch (e: any) { setErr(e.message); }
  }
  return (
    <div className="card stack">
      <h2>White-label partners</h2>
      <p className="muted small" style={{ marginTop: 0 }}>
        A partner&apos;s schools see the partner&apos;s app name, colour and logo. If you point the partner&apos;s own web address
        (e.g. <code>classpilot.partner.in</code>) at this app and enter it as the domain, their sign-in page is branded too.
      </p>
      {err && <div className="alert">{err}</div>}
      {partners.length > 0 && (
        <table>
          <thead><tr><th>Partner</th><th>App name</th><th>Colour</th><th>Domain</th><th /></tr></thead>
          <tbody>
            {partners.map((p) => (
              <tr key={p.id}>
                <td><b>{p.name}</b></td><td>{p.app_name}</td>
                <td><span style={{ display: "inline-block", width: 18, height: 18, borderRadius: 4, background: p.brand_color, verticalAlign: "middle" }} /> {p.brand_color}</td>
                <td>{p.domain ?? "—"}</td>
                <td><button className="ghost" onClick={() => setF({ ...p, logo_url: p.logo_url ?? "", domain: p.domain ?? "" })}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form className="row" onSubmit={save} style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ flex: 1, minWidth: 160 }}><label>Partner name</label><input value={f.name} onChange={set("name")} required /></div>
        <div className="field" style={{ flex: 1, minWidth: 160, marginTop: 0 }}><label>App name shown</label><input placeholder="e.g. SmartClass AI" value={f.app_name} onChange={set("app_name")} /></div>
        <div className="field" style={{ width: 110, marginTop: 0 }}><label>Colour</label><input type="color" value={f.brand_color} onChange={set("brand_color")} style={{ height: 44, padding: 4 }} /></div>
        <div className="field" style={{ flex: 1, minWidth: 180, marginTop: 0 }}><label>Logo URL (https)</label><input value={f.logo_url} onChange={set("logo_url")} /></div>
        <div className="field" style={{ flex: 1, minWidth: 160, marginTop: 0 }}><label>Domain (optional)</label><input placeholder="classpilot.partner.in" value={f.domain} onChange={set("domain")} /></div>
        <button>{f.id ? "Save partner" : "Add partner"}</button>
        {f.id ? <button type="button" className="ghost" onClick={() => setF(blank)}>Cancel</button> : null}
      </form>
      {partners.length > 0 && (
        <form className="row" onSubmit={addPartnerAdmin} style={{ alignItems: "flex-end" }}>
          <div className="field" style={{ width: 200 }}>
            <label>Add partner admin for</label>
            <select value={pa.partner_id} onChange={(e) => setPa({ ...pa, partner_id: e.target.value })} required>
              <option value="">Choose partner…</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex: 1, minWidth: 160, marginTop: 0 }}><label>Name</label><input value={pa.name} onChange={(e) => setPa({ ...pa, name: e.target.value })} required /></div>
          <div className="field" style={{ flex: 1, minWidth: 200, marginTop: 0 }}><label>Email</label><input type="email" value={pa.email} onChange={(e) => setPa({ ...pa, email: e.target.value })} required /></div>
          <button>Create partner admin</button>
        </form>
      )}
    </div>
  );
}
