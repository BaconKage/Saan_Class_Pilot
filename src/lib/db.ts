import "server-only";
import bcrypt from "bcryptjs";

/**
 * One tiny query function for the whole app.
 * - On Vercel (DATABASE_URL set): real Postgres via `pg` (Neon, Supabase, RDS... any Postgres).
 * - Locally (no DATABASE_URL): PGlite, an embedded Postgres stored in ./.pglite. Same SQL, no install.
 */
type Row = Record<string, any>;
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>;

const g = globalThis as unknown as { __cpRunner?: Promise<Runner>; __cpReady?: Promise<void> };

/**
 * Find the database connection string. Vercel's Neon integration may add a prefix
 * (e.g. STORAGE_DATABASE_URL), so accept any name ending in DATABASE_URL or POSTGRES_URL.
 */
function databaseUrl(): string | undefined {
  const env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  for (const suffix of ["DATABASE_URL", "POSTGRES_URL"]) {
    const key = Object.keys(env).find((k) => k.endsWith(`_${suffix}`) && env[k]);
    if (key) return env[key];
  }
  return undefined;
}

async function makeRunner(): Promise<Runner> {
  const url = databaseUrl();
  if (url) {
    const { Pool } = await import("pg");
    const local = /localhost|127\.0\.0\.1/.test(url);
    const pool = new Pool({
      connectionString: url,
      max: 5,
      ssl: local ? undefined : { rejectUnauthorized: false },
      keepAlive: true,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on("error", (e) => console.error("idle database connection closed", e.message)); // the pool opens a new one
    if (process.env.VERCEL) {
      // Vercel pauses the server between requests. This closes idle connections first, so the next request
      // never waits on a connection that died while the server was paused.
      const { attachDatabasePool } = await import("@vercel/functions");
      attachDatabasePool(pool);
    }
    return async (text, params = []) => (await pool.query(text, params as any[])).rows;
  }
  if (process.env.VERCEL) {
    // List matching setting NAMES only (never values) to make the problem easy to diagnose.
    const seen = Object.keys(process.env).filter((k) => /DATABASE|POSTGRES|PG/.test(k));
    throw new Error(
      "No database connection found. In Vercel, connect a Postgres database (Storage > Neon) to this project " +
        "for the Production environment, then redeploy." +
        (seen.length ? ` Database settings found: ${seen.join(", ")}.` : " No database settings are visible to this deployment."),
    );
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.pglite");
  await db.waitReady;
  return async (text, params = []) => (await db.query<Row>(text, params as any[])).rows;
}

async function runner(): Promise<Runner> {
  if (!g.__cpRunner) g.__cpRunner = makeRunner();
  return g.__cpRunner;
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const run = await runner();
  return (await run(text, params)) as T[];
}

export async function q1<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS partners (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    app_name TEXT NOT NULL DEFAULT 'ClassPilot',
    brand_color TEXT NOT NULL DEFAULT '#0f766e',
    logo_url TEXT,
    domain TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS schools (
    id SERIAL PRIMARY KEY,
    partner_id INT REFERENCES partners(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    city TEXT,
    board TEXT,
    join_code TEXT UNIQUE NOT NULL,
    pilot_ends DATE,
    status TEXT NOT NULL DEFAULT 'active',
    daily_limit INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    partner_id INT REFERENCES partners(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    board TEXT, grade TEXT, subject TEXT, language TEXT, topic TEXT,
    content JSONB NOT NULL,
    shared BOOLEAN NOT NULL DEFAULT false,
    test_mode BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS source_name TEXT`,
  `CREATE INDEX IF NOT EXISTS items_school_idx ON items(school_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS usage_log (
    id SERIAL PRIMARY KEY,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    model TEXT,
    input_tokens INT NOT NULL DEFAULT 0,
    output_tokens INT NOT NULL DEFAULT 0,
    seconds REAL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS usage_school_idx ON usage_log(school_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS quiz_sessions (
    id SERIAL PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    item_id INT REFERENCES items(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    current_q INT NOT NULL DEFAULT -1,
    state TEXT NOT NULL DEFAULT 'lobby',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS quiz_players (
    id SERIAL PRIMARY KEY,
    session_id INT NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
    nickname TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (session_id, nickname)
  )`,
  `CREATE TABLE IF NOT EXISTS quiz_answers (
    id SERIAL PRIMARY KEY,
    session_id INT NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
    player_id INT NOT NULL REFERENCES quiz_players(id) ON DELETE CASCADE,
    q_index INT NOT NULL,
    choice INT NOT NULL,
    correct BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (player_id, q_index)
  )`,
  `ALTER TABLE quiz_sessions ADD COLUMN IF NOT EXISTS section TEXT`,
  `ALTER TABLE quiz_sessions ADD COLUMN IF NOT EXISTS recorded BOOLEAN NOT NULL DEFAULT false`,
  // Class results kept after a live quiz: totals per question only. No nicknames, no single student's answers.
  `CREATE TABLE IF NOT EXISTS quiz_runs (
    id SERIAL PRIMARY KEY,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    item_id INT REFERENCES items(id) ON DELETE SET NULL,
    title TEXT, grade TEXT, section TEXT, subject TEXT, topic TEXT,
    players INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS quiz_runs_school_idx ON quiz_runs(school_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS quiz_run_questions (
    id SERIAL PRIMARY KEY,
    run_id INT NOT NULL REFERENCES quiz_runs(id) ON DELETE CASCADE,
    q_index INT NOT NULL,
    concept TEXT, question TEXT,
    answered INT NOT NULL DEFAULT 0,
    correct INT NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS quiz_run_questions_idx ON quiz_run_questions(run_id)`,
  `ALTER TABLE usage_log ADD COLUMN IF NOT EXISTS grade TEXT`,
  `ALTER TABLE usage_log ADD COLUMN IF NOT EXISTS subject TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Mistakes teachers report. Holds a copy of the slide or question, so it still makes sense after an edit or delete.
  `CREATE TABLE IF NOT EXISTS mistake_reports (
    id SERIAL PRIMARY KEY,
    school_id INT REFERENCES schools(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    item_id INT REFERENCES items(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    title TEXT, board TEXT, grade TEXT, subject TEXT, language TEXT,
    place INT,
    reason TEXT NOT NULL,
    note TEXT,
    excerpt TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    done_at TIMESTAMPTZ
  )`,
  `CREATE INDEX IF NOT EXISTS mistake_reports_idx ON mistake_reports(done_at, created_at DESC)`,
];

async function migrate() {
  const run = await runner();
  for (const stmt of SCHEMA) await run(stmt);

  // First start: create the SAAN admin from environment variables.
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const existing = await run(`SELECT id FROM users WHERE email = $1`, [email]);
    if (existing.length === 0) {
      const hash = await bcrypt.hash(password, 10);
      await run(
        `INSERT INTO users (role, name, email, password_hash) VALUES ('saan_admin', 'SAAN Admin', $1, $2)`,
        [email, hash],
      );
    }
  }
}

export function ready(): Promise<void> {
  if (!g.__cpReady) {
    g.__cpReady = migrate().catch((err) => {
      g.__cpReady = undefined; // retry on next request
      throw err;
    });
  }
  return g.__cpReady;
}
