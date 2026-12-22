# SAAN ClassPilot (Vercel edition)

An AI teaching co-pilot for interactive panels. Teachers pick a board, class, subject, language and chapter, and get:

- **Lessons**: professional slides in 12 layouts (title and hook, key points, labelled diagram or chart, cycle, step-by-step process, comparison, formula, big fact, worked example, simulation, activity with a countdown timer, summary), plus key words and teacher tips. Maths and chemistry are typeset properly (fractions, powers, roots, chemical formulas like H₂O). Presenter: full screen, arrow keys and panel remotes, step-by-step reveal, a pen to write on slides, an all-slides overview, and 4 themes (Classic, Chalkboard, Night, Sunny).
- **Real diagrams**: 33 labelled drawings (heart, cells, circuits, lenses, Earth's layers…) with labels in the lesson's language, and graphs, bar and pie charts, number lines, fraction bars, trees and Venn diagrams drawn from data. The AI chooses the diagram; the app draws it, so the picture is never made up. 40 interactive PhET simulations open on the slide.
- **Question papers**: 20 to 80 marks, with sections, a separate answer key and a marking scheme. Classes 11 and 12 follow CBSE's 50% competency share. Print, or download as an editable Word file with real Word equations.
- **Chapter picker**: choose the class, subject and chapter from the NCERT 2026-27 list, or type any topic.
- **Class progress**: after each live quiz, see which ideas a class understood and which to teach again. Principals get a monthly report to print.
- **Downloads**: lessons as PDF or PowerPoint (with speaker notes).
- **From the teacher's own material**: upload textbook pages (PDF or photos, including a phone photo), Word notes (.docx), old PowerPoint slides (.pptx), or paste text, and ClassPilot builds the lesson, quiz or recap from it. Up to 6 files and 4 MB per request (Vercel's limit); photos are shrunk in the browser first. Files are sent to the AI and not stored; only the file names are saved.
- **Quizzes**: practise on the board, or run a **live quiz** where students join on their phones with a QR code or a 6-digit code.
- **Recaps**: class notes, homework and a parent message, with "Copy for WhatsApp".
- **Make quiz / Make recap** from any lesson in one click.
- **Editing** before class, a personal **library**, and **sharing** with colleagues in the same school.
- **Admin**: SAAN, white-label partners and principals each manage their own schools, teachers, pilot dates, daily limits and usage.
- **Report a mistake** on every lesson, quiz, paper and recap. SAAN (and a partner, for its own schools) reads the reports in **Admin** and marks them as done.
- Languages: English, Hindi, English + Hindi, Kannada, Tamil, Telugu, Malayalam, Marathi, Bengali, Gujarati.

---

## 1. How the backend works

```
Panel / laptop / phone browser
        │
        ▼
Vercel (Next.js app: pages + API routes in src/app/api)
        │                         │
        ▼                         ▼
Postgres database (Neon)     Claude API (Anthropic)
schools, teachers, lessons,  writes lessons, quizzes and recaps
quiz answers, usage          using SAAN's own API key
```

| Part | What it does | Where |
|---|---|---|
| **Sign-in** | Email and password. Passwords are hashed (bcrypt); the session is a signed cookie that lasts 30 days so the panel stays signed in. | `src/lib/auth.ts` |
| **Roles** | `saan_admin` (everything), `partner_admin` (their partner's schools), `school_admin` (principal: their school), `teacher`. | `src/lib/school.ts` |
| **AI** | The server sends the teacher's choices to Claude with a fixed classroom prompt and a JSON schema, so the answer always has the right shape (slides, questions, notes). If Claude's safety filter wrongly declines a topic (this can happen with biology chapters), the API retries on a fallback model automatically. | `src/lib/ai.ts` |
| **Test mode** | With no `ANTHROPIC_API_KEY`, the app still works end to end and returns placeholder content, marked "test". | `src/lib/ai.ts` |
| **Limits and billing data** | Every AI call is logged per school and teacher with token counts. Each school has a daily limit (default 60). Paused schools and expired pilots cannot generate. | `usage_log` table |
| **Live quiz** | Phones and the board check for updates every 1.5 seconds. This works on Vercel, which does not keep live connections open. Fine for a class of 40–60. | `src/app/api/live`, `src/app/api/play` |
| **Children's data (DPDP)** | Students have no accounts. They type a nickname only. Quiz nicknames and answers are deleted within 24 hours by a job that runs twice a day (`vercel.json`). Only class totals per question are kept, for Class progress. | `src/lib/live.ts` |
| **Password reset** | An emailed link that works once, for 45 minutes. Needs Resend (below). Without it, the principal or SAAN resets the password. | `src/lib/mail.ts`, `src/app/api/auth` |
| **Papers and downloads** | The mark plan is fixed in code, so sections always add up; the AI writes the questions. Word, PDF and PowerPoint files are made in the teacher's browser. | `src/lib/paper.ts`, `src/lib/docx.ts`, `src/lib/export-slides.ts` |
| **White-label** | A partner has its own app name, colour, logo and (optionally) web address. Its schools see that brand; its web address shows that brand on the sign-in page. | `partners` table |
| **Database** | Postgres. Tables are created automatically on first start. Locally it uses an embedded Postgres in `./.pglite`, so you need nothing installed. | `src/lib/db.ts` |

The first SAAN admin account is created automatically from `ADMIN_EMAIL` and `ADMIN_PASSWORD` the first time the app starts.

---

## 2. Put it on Vercel (about 20 minutes)

You need: a GitHub account, a Vercel account and an Anthropic account. Vercel's free Hobby plan is fine for trying it yourself, but its terms limit it to non-commercial use, so move to Pro before schools rely on it.

### Step 1: Get the AI key
1. Go to **console.anthropic.com**, sign up with a SAAN email, and add a payment method under **Billing** (prepaid credits, e.g. $20 to start).
2. Under **API keys**, create a key named `classpilot-production`. Copy it somewhere safe; you only see it once.
3. Never paste the key into chats, emails or GitHub. It only goes into Vercel's settings (Step 4).

### Step 2: Put the code on GitHub
1. On github.com, create a new **private** repository called `saan-classpilot` (no README).
2. In PowerShell, in this folder, run each line:
   ```powershell
   git init
   git add .
   git commit -m "SAAN ClassPilot v0.2"
   git branch -M main
   git remote add origin https://github.com/YOUR-ACCOUNT/saan-classpilot.git
   git push -u origin main
   ```
   `.env` files and the local database are excluded by `.gitignore`.

### Step 3: Import into Vercel
1. On **vercel.com**, click **Add New… › Project**, pick the `saan-classpilot` repository, and click **Import**. Don't click Deploy yet if it lets you set variables first (Step 4); if it deploys straight away, that's fine, it will just show an error until Steps 4–5 are done.

### Step 4: Add the settings (Environment Variables)
In the project: **Settings › Environment Variables**. Add:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | the key from Step 1 |
| `AUTH_SECRET` | a long random string. Make one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `ADMIN_EMAIL` | your login, e.g. `you@saanpro.com` |
| `ADMIN_PASSWORD` | a strong password (change it later under **My account**) |
| `CLAUDE_EFFORT` | `low` (fastest). Try `medium` later if you want more careful lessons. |
| `RESEND_API_KEY` | optional, for "Forgot password" emails: a key from **resend.com** |
| `MAIL_FROM` | optional, with the key above: the sender, e.g. `SAAN ClassPilot <no-reply@yourdomain.com>`. Verify the domain in Resend first. |
| `APP_URL` | optional: your own web address, used in password emails, e.g. `https://classpilot.yourdomain.com` |

### Step 5: Add the database
1. In the project, open the **Storage** tab › **Create Database** › **Neon** (Serverless Postgres) › free plan, region **Singapore** or **Mumbai** if offered (closest to Indian schools).
2. Connect it to the project. Vercel adds `DATABASE_URL` for you.
3. Also set the project's **Function Region** (Settings › Functions) to the same region, so the app and database are close.

### Step 6: Deploy
**Deployments › Redeploy** (or push any change to GitHub). Open the `*.vercel.app` link, sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and generate one lesson to confirm the AI works (the yellow "Test mode" strip disappears once the key is set).

### Step 7 (optional): Your own web address
**Settings › Domains › Add** `classpilot.saanpro.com`, then add the DNS record Vercel shows at whoever manages `saanpro.com`.

### Updating later
Change code, then `git add . ; git commit -m "..." ; git push`. Vercel redeploys automatically in about a minute.

---

## 3. The easiest way for teachers to test it

Teachers never install anything. Each school gets a **join code**; teachers create their own accounts with it.

**SAAN, once per school (2 minutes)**
1. Sign in › **Admin** › **Add a pilot school** (name, city, board; the pilot end date defaults to 60 days).
2. Click **Manage** on the school › **Share on WhatsApp** (or **Copy link**). The link looks like `https://classpilot.saanpro.com/join?code=GRE-8Y2K`.
3. Optional: add the principal under **Add a person › Principal / admin**. You get a temporary password to give them. The principal can then invite and manage their own teachers.

**Teacher, first time (1 minute)**
1. Open the link on a laptop or the panel's browser, type name, email and a password. They're in.
2. **Create › Lesson**, pick class, subject, language, pick the chapter, click **Create lesson slides**. Wait 20–60 seconds.
3. Click **Full screen** and teach. Afterwards: **Make quiz** › **Start live quiz**. Students scan the QR code on the board with any phone.
4. **Make recap** › **Copy for WhatsApp** to send the parent message.

**What to ask pilot teachers to try in week 1** (a simple checklist works well):
- 3 lessons in their own subject, at least one in Hindi or the regional language.
- 1 live quiz with the class on phones (or 4–5 shared phones in groups).
- 1 recap sent to the parents' group.
- Edit at least one lesson before class, and share one with a colleague.

**What you watch** in **Admin**: mistakes teachers report, generations per school, active teachers in the last 7 days, last sign-in per teacher, and estimated AI cost. Pause a school or extend its pilot from the same page. A 15-minute call with each school after week 1 and week 4 gives you the case study.

**Tips for pilots**
- Panels: use Chrome or Edge on the panel's Android side or the OPS PC. Sign in once; it stays signed in for 30 days.
- Students without phones: run the quiz in groups, or use the board's **practice mode** (tap the answer on the panel).
- Forgotten password: use **Forgot password?** on the sign-in page (once email is set up), or the principal or SAAN clicks **Reset password** next to the teacher.

---

## 4. Running it on your own computer

```powershell
npm install
copy .env.example .env.local
npm run dev
```
Open http://localhost:3000 and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`. Without `ANTHROPIC_API_KEY` it runs in test mode. Add the key to `.env.local` to try real AI locally.

Automated check of the whole flow (sign-in, schools, joining, generation, sharing, papers, live quiz, progress, reports, password reset, limits, partners), against a fresh test-mode server:
```powershell
npm run build
$env:RESEND_API_KEY="test"; $env:MAIL_FROM="test@example.com"; $env:RESEND_API_URL="http://localhost:3199/emails"
npx next start -p 3100
```
Then in a second terminal:
```powershell
$env:BASE="http://localhost:3100"; $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="change-me-now"; npm run test:api
```

---

## 5. Costs (estimates)

- **Vercel**: the free Hobby plan is for non-commercial use only; for school pilots of a SAAN product, use Pro ($20/month per team member).
- **Neon database**: free plan is enough for pilots.
- **AI**: `claude-opus-5-5` costs $4 per million input tokens and $20 per million output tokens. A lesson is roughly 2,000 tokens in and 3,000–6,000 out, so about **$0.07–0.13 (₹6–11) per lesson**; quizzes and recaps cost less, and a long question paper costs more. These are estimates: the real figures appear in **Admin › Est. AI cost** after the first week. To roughly halve AI cost, set `CLAUDE_MODEL=claude-sonnet-5-5`, and compare lesson quality first.
- The per-school daily limit (default 60) caps the worst case.

## 6. Known limits of this version

- Uploads are limited to about 4 MB per request by Vercel. For a whole textbook chapter, upload only the pages needed, or photos of them. Old .doc/.ppt files must be saved as .docx/.pptx or PDF first. A big PDF costs more AI tokens (roughly ₹0.5–1 extra per page, since each page is sent as text and as an image).
- No offline mode: the panel needs internet to generate and to run live quizzes (presenting an already-open lesson keeps working).
- No voice commands, handwriting recognition, Google/Microsoft sign-in or billing yet.
- Simulations need internet on the panel. They are PhET versions under the CC BY 4.0 licence, pinned in `src/lib/sims.ts`. Newer PhET versions need a paid licence for commercial use, so do not update the version numbers without checking, and keep the credit line.
- In a downloaded PowerPoint, plain slides are editable text; formulas, diagrams and cycles are pictures.
- Chapter lists cover NCERT books. Other boards can type any topic. Check the Class 3 EVS list (chapters 4 to 8) against the printed book.
- The privacy and terms pages describe what the app does. Have a lawyer review them before a paid launch.
- Live quiz uses polling every 1.5 s; good for one class per quiz, not for 1,000-student events.
- Facts in AI lessons should be checked by the teacher, as with any AI content. The editor makes corrections quick.
