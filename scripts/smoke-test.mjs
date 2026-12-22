// End-to-end API check. Run against a server in TEST MODE (no ANTHROPIC_API_KEY) with a fresh database:
//   BASE=http://localhost:3100 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/smoke-test.mjs
// To test password reset emails too, start the server with
//   RESEND_API_KEY=test MAIL_FROM=test@example.com RESEND_API_URL=http://localhost:3199/emails
import http from "node:http";
const BASE = process.env.BASE || "http://localhost:3000";
const ADMIN = { email: process.env.ADMIN_EMAIL || "admin@example.com", password: process.env.ADMIN_PASSWORD || "change-me-now" };

let passed = 0;
let failed = 0;
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name} ${extra}`); }
}

function client() {
  let cookie = "";
  return async function call(path, { method, body, form } = {}) {
    const res = await fetch(BASE + path, {
      method: method ?? (body || form ? "POST" : "GET"),
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: form ?? (body ? JSON.stringify(body) : undefined),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    let data = null;
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  };
}

const stamp = Date.now().toString(36);
const admin = client();
const teacher = client();
const teacher2 = client();
const principal = client();
const anon = client();

console.log("Auth");
let r = await admin("/api/auth/login", { body: { email: ADMIN.email, password: "wrong" } });
check("wrong password rejected", r.status === 401);
r = await admin("/api/auth/login", { body: ADMIN });
check("SAAN admin signs in", r.status === 200, JSON.stringify(r.data));
r = await admin("/api/me");
check("me returns saan_admin", r.data?.user?.role === "saan_admin");
check("test mode reported", r.data?.ai?.configured === false);
r = await anon("/api/items");
check("signed-out request blocked", r.status === 401);

console.log("Schools and joining");
r = await admin("/api/admin/schools", { body: { name: "Greenwood High " + stamp, city: "Bengaluru", board: "CBSE", pilot_ends: "2099-12-31" } });
check("admin creates school", r.status === 200 && r.data.school.join_code, JSON.stringify(r.data));
const school = r.data.school;
r = await admin("/api/admin/schools", { body: { name: "Other School " + stamp } });
const other = r.data.school;
r = await teacher("/api/auth/join", { body: { code: "NOPE-0000", name: "X", email: `x${stamp}@t.in`, password: "password123" } });
check("bad school code rejected", r.status === 404);
r = await teacher("/api/auth/join", { body: { code: school.join_code.toLowerCase(), name: "Asha Rao", email: `asha${stamp}@t.in`, password: "password123" } });
check("teacher joins with school code (case-insensitive)", r.status === 200, JSON.stringify(r.data));
r = await teacher("/api/me");
check("teacher is in the school", r.data?.user?.school_id === school.id && r.data.user.role === "teacher");
r = await teacher2("/api/auth/join", { body: { code: other.join_code, name: "Bala", email: `bala${stamp}@t.in`, password: "password123" } });
check("teacher from another school joins", r.status === 200);
r = await teacher("/api/auth/join", { body: { code: school.join_code, name: "Dup", email: `asha${stamp}@t.in`, password: "password123" } });
check("duplicate email rejected", r.status === 409);

console.log("Generation (test mode)");
const base = { board: "CBSE (NCERT)", grade: "7", subject: "Science", language: "English", topic: "The water cycle" };
r = await teacher("/api/generate", { body: { kind: "lesson", ...base, count: 5 } });
check("lesson generated", r.status === 200 && r.data.id, JSON.stringify(r.data));
const lessonId = r.data.id;
r = await teacher(`/api/items/${lessonId}`);
check("lesson has 5 slides", r.data?.item?.content?.slides?.length === 5);
check("lesson marked test mode", r.data?.item?.test_mode === true);
r = await teacher("/api/generate", { body: { kind: "quiz", from_item_id: lessonId, language: "Hindi" } });
check("quiz made from lesson", r.status === 200);
const quizId = r.data.id;
r = await teacher(`/api/items/${quizId}`);
check("quiz inherits lesson topic", r.data?.item?.topic === "The water cycle" && r.data.item.language === "Hindi");
r = await teacher("/api/generate", { body: { kind: "recap", from_item_id: lessonId } });
check("recap made from lesson", r.status === 200);
r = await teacher("/api/generate", { body: { kind: "lesson", board: "CBSE" } });
check("missing fields rejected", r.status === 400);

console.log("Library and sharing");
r = await teacher("/api/items?scope=mine");
check("library lists 3 items", r.data?.items?.length === 3);
r = await teacher2(`/api/items/${lessonId}`);
check("other school cannot see lesson", r.status === 404);
r = await admin("/api/admin/users", { body: { role: "school_admin", school_id: school.id, name: "Principal P", email: `p${stamp}@t.in` } });
check("admin creates principal with temp password", r.status === 200 && r.data.temp_password);
r = await principal("/api/auth/login", { body: { email: `p${stamp}@t.in`, password: r.data.temp_password } });
check("principal signs in with temp password", r.status === 200);
r = await principal(`/api/items/${lessonId}`);
check("principal cannot see unshared lesson", r.status === 404);
r = await teacher(`/api/items/${lessonId}`, { method: "PATCH", body: { shared: true } });
r = await principal(`/api/items/${lessonId}`);
check("shared lesson visible to colleague", r.status === 200);
r = await principal("/api/items?scope=school");
check("school library shows shared item", r.data?.items?.some((i) => i.id === lessonId));
r = await teacher2(`/api/items/${lessonId}`);
check("shared lesson still hidden from other school", r.status === 404);
r = await teacher(`/api/items/${lessonId}`, { method: "PATCH", body: { content: { title: "Edited title", summary: "s", learning_objectives: [], slides: [], key_terms: [], teacher_tips: [] }, title: "Edited title" } });
r = await teacher(`/api/items/${lessonId}`);
check("teacher edits saved", r.data?.item?.title === "Edited title");

console.log("Live quiz");
r = await teacher("/api/live", { body: { item_id: quizId } });
check("live quiz started", r.status === 200 && /^\d{6}$/.test(r.data.code), JSON.stringify(r.data));
const code = r.data.code;
await teacher(`/api/live/${code}`, { body: { action: "section", section: "B" } });
r = await teacher2(`/api/live/${code}`);
check("other teacher can't run this quiz", r.status === 403);
const s1 = await anon("/api/play/join", { body: { code, nickname: "Riya" } });
const s2 = await anon("/api/play/join", { body: { code, nickname: "Kabir" } });
check("two students join", s1.status === 200 && s2.status === 200);
r = await anon("/api/play/join", { body: { code, nickname: "Riya" } });
check("duplicate nickname rejected", r.status === 409);
r = await teacher(`/api/live/${code}`);
check("board shows 2 players in lobby", r.data?.players?.length === 2 && r.data.state === "lobby");
r = await anon(`/api/play/${code}?token=${s1.data.token}`, { body: { token: s1.data.token, q_index: 0, choice: 0 } });
check("answer before start rejected", r.status === 400);
await teacher(`/api/live/${code}`, { body: { action: "next" } });
r = await anon(`/api/play/${code}?token=${s1.data.token}`);
check("student sees question without answer", r.data?.state === "question" && r.data.question && r.data.answer_index === null);
const correct = (await teacher(`/api/items/${quizId}`)).data.item.content.questions[0].answer_index;
await anon(`/api/play/${code}`, { body: { token: s1.data.token, q_index: 0, choice: correct } });
await anon(`/api/play/${code}`, { body: { token: s2.data.token, q_index: 0, choice: (correct + 1) % 4 } });
r = await anon(`/api/play/${code}`, { body: { token: s1.data.token, q_index: 0, choice: (correct + 2) % 4 } });
r = await teacher(`/api/live/${code}`);
check("board counts 2 answers", r.data?.answered === 2);
await teacher(`/api/live/${code}`, { body: { action: "reveal" } });
r = await anon(`/api/play/${code}?token=${s1.data.token}`);
check("after reveal: answer shown, first answer kept, score 1", r.data?.answer_index === correct && r.data.my_choice === correct && r.data.score === 1);
await teacher(`/api/live/${code}`, { body: { action: "end" } });
r = await teacher(`/api/live/${code}`);
check("leaderboard ranks Riya first", r.data?.state === "ended" && r.data.leaderboard[0]?.nickname === "Riya");

console.log("Class progress and report");
r = await teacher("/api/progress");
let c0 = r.data?.concepts?.[0];
check("quiz result kept as class totals (1 of 2 right)", r.data?.concepts?.length === 1 && c0.answered === 2 && c0.correct === 1, JSON.stringify(r.data));
check("result carries class and section", c0?.grade === "7" && c0.section === "B" && c0.subject === "Science" && !!c0.concept);
check("no nickname anywhere in the results", !JSON.stringify(r.data).includes("Riya") && !JSON.stringify(r.data).includes("Kabir"));
await teacher(`/api/live/${code}`, { body: { action: "end" } });
r = await teacher("/api/progress");
check("ending twice does not count twice", r.data?.runs?.length === 1 && r.data.runs[0].players === 2);
r = await principal("/api/progress");
check("principal sees the school's results", r.data?.scope === "school" && r.data.runs.length === 1 && r.data.runs[0].teacher === "Asha Rao");
r = await teacher2("/api/progress");
check("another school's teacher sees none of it", r.status === 200 && r.data.concepts.length === 0 && r.data.runs.length === 0);
r = await principal(`/api/progress?school=${other.id}`);
check("principal can't read another school's results", r.status === 403);
const month = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 7);
r = await principal(`/api/report?month=${month}`);
const asha = r.data?.teachers?.find((t) => t.name === "Asha Rao");
check("monthly report counts each teacher's work", asha?.lessons === 1 && asha.quizzes === 1 && asha.recaps === 1 && asha.live === 1, JSON.stringify(r.data));
check("monthly report totals and subjects", r.data?.runs?.players === 2 && r.data.bySubject[0]?.subject === "Science" && r.data.bySubject[0].n === 3);
r = await principal("/api/report?month=2020-01");
check("an old month is empty", r.status === 200 && r.data.byKind.length === 0 && r.data.concepts.length === 0);
check("bad month rejected", (await principal("/api/report?month=2026-13")).status === 400);
check("teacher can't open the report", (await teacher(`/api/report?month=${month}`)).status === 403);
check("principal can't open another school's report", (await principal(`/api/report?month=${month}&school=${other.id}`)).status === 403);
r = await anon("/api/cron/purge");
check("clean-up job runs and keeps today's quiz", r.status === 200 && (await teacher(`/api/live/${code}`)).data?.state === "ended");

console.log("Admin controls");
r = await teacher("/api/admin/overview");
check("teacher blocked from admin", r.status === 403);
r = await principal("/api/admin/overview");
check("principal sees only own school", r.status === 200 && r.data.schools.length === 1 && r.data.schools[0].id === school.id);
r = await admin("/api/admin/overview");
const row = r.data?.schools?.find((s) => s.id === school.id);
check("admin sees usage for school (3 gens)", row?.gens_30d === 3, JSON.stringify(row));
r = await principal(`/api/admin/schools/${other.id}`);
check("principal can't open another school", r.status === 403);
r = await principal("/api/admin/users", { body: { role: "teacher", name: "New T", email: `nt${stamp}@t.in` } });
check("principal adds a teacher", r.status === 200 && r.data.temp_password);
r = await principal("/api/admin/users", { body: { role: "saan_admin", name: "Sneaky", email: `s${stamp}@t.in` } });
check("principal can't create SAAN admin", r.status === 403);
r = await principal(`/api/admin/schools/${school.id}`, { method: "PATCH", body: { status: "paused" } });
r = await admin("/api/admin/overview");
check("principal can't pause own school", r.data.schools.find((s) => s.id === school.id).status === "active");
await admin(`/api/admin/schools/${school.id}`, { method: "PATCH", body: { status: "paused" } });
r = await teacher("/api/generate", { body: { kind: "lesson", ...base } });
check("paused school can't generate", r.status === 403);
await admin(`/api/admin/schools/${school.id}`, { method: "PATCH", body: { status: "active", pilot_ends: "2020-01-01" } });
r = await teacher("/api/generate", { body: { kind: "lesson", ...base } });
check("expired pilot can't generate", r.status === 403);
await admin(`/api/admin/schools/${school.id}`, { method: "PATCH", body: { pilot_ends: "2099-12-31", daily_limit: 3 } });
r = await teacher("/api/generate", { body: { kind: "lesson", ...base } });
check("daily limit enforced (3 used of 3)", r.status === 429, JSON.stringify(r.data));
await admin(`/api/admin/schools/${school.id}`, { method: "PATCH", body: { daily_limit: null } });
r = await anon("/api/auth/join", { body: { code: school.join_code, name: "Late", email: `late${stamp}@t.in`, password: "password123" } });
check("join still works after re-activation", r.status === 200);

console.log("White-label partner");
r = await admin("/api/admin/partners", { body: { name: "EduVision " + stamp, app_name: "SmartBoard AI", brand_color: "#7c3aed", domain: `ev${stamp}.example.in` } });
check("admin creates partner", r.status === 200, JSON.stringify(r.data));
const partner = r.data.partner;
await admin(`/api/admin/schools/${other.id}`, { method: "PATCH", body: { partner_id: partner.id } });
r = await teacher2("/api/me");
check("partner school sees partner branding", r.data?.brand?.app_name === "SmartBoard AI" && r.data.brand.brand_color === "#7c3aed");
r = await teacher("/api/me");
check("SAAN school keeps SAAN branding", r.data?.brand?.app_name === "SAAN ClassPilot");
const res = await fetch(BASE + "/api/brand", { headers: { "x-forwarded-host": `ev${stamp}.example.in` } });
check("partner domain brands the sign-in page", (await res.json()).app_name === "SmartBoard AI");
r = await admin("/api/admin/partners", { body: { name: "Bad", brand_color: "red" } });
check("bad colour rejected", r.status === 400);

console.log("Reporting mistakes");
{
  const report = (who, id, body) => who(`/api/items/${id}/report`, { body });
  const list = async (who, done) => (await who(`/api/admin/reports${done ? "?done=1" : ""}`)).data?.reports ?? [];
  r = await teacher("/api/generate", { body: { kind: "lesson", ...base, count: 5 } });
  const aLesson = r.data.id;
  const lesson = (await teacher(`/api/items/${aLesson}`)).data.item.content;
  r = await report(teacher, aLesson, { reason: "fact", place: 2, note: `Wrong year ${stamp}` });
  check("teacher reports a slide", r.status === 200, JSON.stringify(r.data));
  r = await admin("/api/admin/reports");
  let mine = r.data?.reports?.find((x) => x.note === `Wrong year ${stamp}`);
  check("SAAN sees the report with school and teacher", mine?.school === school.name && mine.teacher === "Asha Rao" && mine.place === 2 && r.data.open >= 1, JSON.stringify(mine ?? r.data));
  check("report keeps a copy of the slide", !!mine?.excerpt?.includes(lesson.slides[1].heading), mine?.excerpt);

  r = await teacher("/api/generate", { body: { kind: "quiz", ...base, count: 3 } });
  const quizId = r.data.id;
  r = await report(teacher, quizId, { reason: "answer", place: 3 });
  mine = (await list(admin)).find((x) => x.item_id === quizId);
  check("quiz question reported with its answer", r.status === 200 && mine?.place === 3 && /Answer: [A-D]\./.test(mine.excerpt), JSON.stringify(mine));
  r = await teacher("/api/generate", { body: { kind: "paper", ...base, grade: "10", count: 20 } });
  const paperId = r.data.id;
  r = await report(teacher, paperId, { reason: "syllabus", place: 1 });
  check("paper question reported", r.status === 200, JSON.stringify(r.data));
  r = await teacher("/api/generate", { body: { kind: "recap", ...base } });
  const recapId = r.data.id;
  r = await report(teacher, recapId, { reason: "language" });
  mine = (await list(admin)).find((x) => x.item_id === recapId);
  check("recap reported with its text", r.status === 200 && mine?.place === null && !!mine.excerpt, JSON.stringify(mine));

  r = await report(teacher2, aLesson, { reason: "fact" });
  check("another school cannot report the item", r.status === 404);
  const colleague = client();
  await colleague("/api/auth/join", { body: { code: school.join_code, name: "Colleague", email: `colleague${stamp}@t.in`, password: "password123" } });
  r = await report(colleague, aLesson, { reason: "fact" });
  check("colleague cannot report a private item", r.status === 404);
  await teacher(`/api/items/${aLesson}`, { method: "PATCH", body: { shared: true } });
  r = await report(colleague, aLesson, { reason: "language", place: 1 });
  check("colleague reports a shared item", r.status === 200, JSON.stringify(r.data));
  r = await report(client(), aLesson, { reason: "fact" });
  check("signed-out report blocked", r.status === 401);
  r = await report(teacher, aLesson, { reason: "constructor" });
  check("unknown reason rejected", r.status === 400);
  r = await report(teacher, aLesson, { reason: "other" });
  check("something else needs a note", r.status === 400);
  r = await report(teacher, aLesson, { reason: "fact", place: 99 });
  check("missing slide rejected", r.status === 400);
  r = await report(teacher, aLesson, { reason: "fact", note: "x".repeat(1001) });
  check("very long note rejected", r.status === 400);

  r = await teacher("/api/admin/reports");
  check("teacher cannot read reports", r.status === 403);
  r = await principal("/api/admin/reports");
  check("principal cannot read reports", r.status === 403);

  // A partner sees reports from its own schools only.
  const boss = client();
  r = await admin("/api/admin/users", { body: { role: "partner_admin", partner_id: partner.id, name: "Partner Boss", email: `boss${stamp}@t.in` } });
  await boss("/api/auth/login", { body: { email: `boss${stamp}@t.in`, password: r.data?.temp_password } });
  r = await teacher2("/api/generate", { body: { kind: "quiz", ...base, count: 3 } });
  const theirs = r.data.id;
  await report(teacher2, theirs, { reason: "fact", place: 1 });
  const seen = await list(boss);
  check("partner sees only its own schools' reports", seen.length === 1 && seen[0].item_id === theirs, JSON.stringify(seen.map((x) => x.item_id)));
  const ours = (await list(admin)).find((x) => x.item_id === aLesson && x.teacher === "Asha Rao");
  r = await boss(`/api/admin/reports/${ours.id}`, { method: "PATCH", body: { done: true } });
  check("partner cannot close another school's report", r.status === 404);

  r = await admin(`/api/admin/reports/${ours.id}`, { method: "PATCH", body: { done: true } });
  check("SAAN marks a report as done", r.status === 200 && !(await list(admin)).some((x) => x.id === ours.id) && (await list(admin, true)).some((x) => x.id === ours.id));
  await admin(`/api/admin/reports/${ours.id}`, { method: "PATCH", body: { done: false } });
  check("a done report can be opened again", (await list(admin)).some((x) => x.id === ours.id));

  await teacher(`/api/items/${quizId}`, { method: "DELETE" });
  mine = (await list(admin)).find((x) => x.kind === "quiz" && x.school === school.name);
  check("report stays readable after the item is deleted", mine && mine.item_id === null && !!mine.excerpt && !!mine.title, JSON.stringify(mine));

  let last = 0;
  let sent = 0;
  for (let i = 0; i < 40 && last !== 429; i++) { last = (await report(teacher, paperId, { reason: "fact" })).status; if (last === 200) sent++; }
  check("daily report limit works", last === 429 && sent === 26, `${sent} more sent, then ${last}`); // 30 a day, 4 already sent above

  const temp = (await admin("/api/admin/schools", { body: { name: "Closing School " + stamp } })).data.school;
  const guest = client();
  await guest("/api/auth/join", { body: { code: temp.join_code, name: "Guest", email: `guest${stamp}@t.in`, password: "password123" } });
  r = await guest("/api/generate", { body: { kind: "recap", ...base } });
  await report(guest, r.data.id, { reason: "fact" });
  const before = (await list(admin)).some((x) => x.school === temp.name);
  await admin(`/api/admin/schools/${temp.id}`, { method: "DELETE" });
  check("reports go when the school is deleted", before && !(await list(admin)).some((x) => x.teacher === "Guest" || x.school === temp.name));
}

console.log("Question papers and diagrams");
for (const [grade, marks, target] of [["12", 70, 50], ["10", 80, 50], ["7", 40, 40], ["4", 20, 30]]) {
  r = await teacher2("/api/generate", { body: { kind: "paper", ...base, grade, topic: "Heat; Light; Sound", count: marks } });
  const p = r.status === 200 ? (await teacher2(`/api/items/${r.data.id}`)).data.item.content : null;
  const qs = p?.sections?.flatMap((s) => s.questions) ?? [];
  const total = qs.reduce((n, x) => n + x.marks, 0);
  const comp = (100 * qs.filter((x) => x.competency).reduce((n, x) => n + x.marks, 0)) / (total || 1);
  check(`Class ${grade}, ${marks} marks: adds up, ${Math.round(comp)}% competency`, total === marks && Math.abs(comp - target) <= 2, JSON.stringify(r.data));
  check("  every question numbered and answered", qs.every((x, k) => x.n === k + 1 && x.answer) && qs.filter((x) => x.type === "mcq").every((x) => x.options.length === 4));
}
r = await teacher2("/api/generate", { body: { kind: "lesson", ...base, count: 14 } });
{
  const slides = (await teacher2(`/api/items/${r.data.id}`)).data.item.content.slides;
  check("lesson can hold a labelled diagram", slides.some((s) => s.layout === "diagram" && s.diagram?.name === "plant-cell" && s.diagram.labels.length === 6));
  check("lesson can hold a graph and a simulation", slides.some((s) => s.diagram?.name === "graph") && slides.some((s) => s.layout === "simulation" && s.simulation));
}

console.log("Passwords");
{
  const mails = [];
  const box = http.createServer((q, s) => { let d = ""; q.on("data", (x) => (d += x)); q.on("end", () => { mails.push(JSON.parse(d)); s.end("{}"); }); }).listen(3199);
  const email = `asha${stamp}@t.in`;
  const phone = client();
  await phone("/api/auth/login", { body: { email, password: "password123" } });
  await new Promise((ok) => setTimeout(ok, 1100)); // sign-in times are kept to the second
  r = await teacher("/api/auth/password", { body: { current: "password123", next: "password456" } });
  check("changing the password keeps this device signed in", r.status === 200 && (await teacher("/api/items")).status === 200);
  check("  and signs out the others", (await phone("/api/items")).status === 401);
  const on = (await anon("/api/auth/forgot")).data?.configured;
  r = await anon("/api/auth/forgot", { body: { email: `nobody${stamp}@t.in` } });
  const r2 = await anon("/api/auth/forgot", { body: { email } });
  check("reply is the same whether or not the email has an account", r.status === 200 && JSON.stringify(r.data) === JSON.stringify(r2.data));
  if (on) {
    await new Promise((ok) => setTimeout(ok, 1200));
    check("one email sent, to the right person", mails.length === 1 && mails[0].to[0] === email, JSON.stringify(mails));
    const link = mails[0]?.text.match(/https?:\/\/\S+/)?.[0] ?? "";
    const token = link.split("#")[1];
    check("link ignores a forged address", !link.includes("evil") && !!token);
    const fresh = client();
    check("short password rejected", (await fresh("/api/auth/reset", { body: { token, password: "short" } })).status === 400);
    check("wrong token rejected", (await fresh("/api/auth/reset", { body: { token: "x" + token, password: "password789" } })).status === 400);
    r = await fresh("/api/auth/reset", { body: { token, password: "password789" } });
    check("reset works and signs in", r.status === 200 && (await fresh("/api/items")).status === 200, JSON.stringify(r.data));
    check("link works only once", (await anon("/api/auth/reset", { body: { token, password: "password000" } })).status === 400);
    check("old password no longer works", (await anon("/api/auth/login", { body: { email, password: "password456" } })).status === 401);
    for (let k = 0; k < 5; k++) await fetch(BASE + "/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-host": "evil.example" }, body: JSON.stringify({ email }) });
    await new Promise((ok) => setTimeout(ok, 1500));
    check("at most 3 emails an hour", mails.length <= 4, String(mails.length));
    check("forged web address never reaches the email", mails.every((m) => !m.html.includes("evil")));
    await teacher("/api/auth/login", { body: { email, password: "password789" } });
  } else console.log("  (email is off: reset links not tested)");
  box.close();
}

console.log("Teacher's own material");
{
  const JSZip = (await import("jszip")).default;
  const fields = { kind: "lesson", board: "CBSE (NCERT)", grade: "8", subject: "Science", language: "English", count: "6" };
  const form = (files, pasted = "") => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    for (const [name, data, type] of files) fd.append("files", new Blob([data], { type }), name);
    fd.append("pasted", pasted);
    return fd;
  };
  r = await teacher2("/api/generate", { form: form([["heat-notes.txt", "Heat flows from a hotter object to a colder one. Conduction, convection, radiation.", "text/plain"]]) });
  check("lesson from a text file (no topic needed)", r.status === 200 && r.data.id, JSON.stringify(r.data));
  let it = (await teacher2(`/api/items/${r.data.id}`)).data?.item;
  check("material file name saved", it?.source_name === "heat-notes.txt");
  check("text was read", it?.content?.summary?.includes("Heat flows from a hotter"));
  check("6 slides with layouts", it?.content?.slides?.length === 6 && it.content.slides.every((x) => x.layout));

  const docx = new JSZip();
  docx.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  docx.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  docx.file("word/document.xml", '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Ohm law: V equals I times R</w:t></w:r></w:p></w:body></w:document>');
  r = await teacher2("/api/generate", { form: form([["ohm.docx", await docx.generateAsync({ type: "uint8array" }), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]]) });
  it = r.status === 200 ? (await teacher2(`/api/items/${r.data.id}`)).data?.item : null;
  check("Word file read", it?.content?.summary?.includes("Ohm law: V equals I times R"), JSON.stringify(r.data));

  const pptx = new JSZip();
  pptx.file("ppt/slides/slide2.xml", '<p:sld xmlns:a="a" xmlns:p="p"><a:p><a:r><a:t>Second slide</a:t></a:r></a:p></p:sld>');
  pptx.file("ppt/slides/slide1.xml", '<p:sld xmlns:a="a" xmlns:p="p"><a:p><a:r><a:t>Magnets &amp; poles</a:t></a:r></a:p></p:sld>');
  r = await teacher2("/api/generate", { form: form([["magnets.pptx", await pptx.generateAsync({ type: "uint8array" }), "application/vnd.openxmlformats-officedocument.presentationml.presentation"]]) });
  it = r.status === 200 ? (await teacher2(`/api/items/${r.data.id}`)).data?.item : null;
  check("PowerPoint slides read in order", it?.content?.summary?.includes("--- Slide 1 --- Magnets & poles --- Slide 2"), JSON.stringify(it?.content?.summary ?? r.data));

  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
  r = await teacher2("/api/generate", { form: form([["page.png", png, "image/png"]], "Extra notes from the teacher") });
  it = r.status === 200 ? (await teacher2(`/api/items/${r.data.id}`)).data?.item : null;
  check("photo + pasted text accepted", it?.source_name === "page.png, Pasted text", JSON.stringify(r.data));

  r = await teacher2("/api/generate", { form: form([["virus.exe", "MZ", "application/octet-stream"]]) });
  check("unsupported file rejected", r.status === 400);
  r = await teacher2("/api/generate", { form: form([["old.doc", "x", "application/msword"]]) });
  check("old .doc explains how to fix", r.status === 400 && /docx/.test(r.data?.error));
  r = await teacher2("/api/generate", { form: form([]) });
  check("no files and no text rejected", r.status === 400);
  r = await teacher2("/api/generate", { form: form([["empty.txt", "   ", "text/plain"]]) });
  check("empty file rejected", r.status === 400);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
