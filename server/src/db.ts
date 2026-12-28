import pg from "pg";

export interface Db {
  query<T = any>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  recovery_code_hash TEXT,
  pace_hours INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS login_attempts (
  email_hash TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS reset_attempts (
  email_hash TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL,
  lesson_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS quiz_results (
  user_id INTEGER NOT NULL,
  subject_id TEXT NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, subject_id)
);
CREATE TABLE IF NOT EXISTS xp_events (
  user_id INTEGER NOT NULL,
  event_key TEXT NOT NULL,
  xp INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_key)
);
CREATE TABLE IF NOT EXISTS daily_challenges (
  user_id INTEGER NOT NULL,
  challenge_date TEXT NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 5,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, challenge_date)
);
CREATE TABLE IF NOT EXISTS activity_days (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS tutor_usage (
  user_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS mock_results (
  user_id INTEGER NOT NULL, subject_id TEXT NOT NULL, best_score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, subject_id)
);
CREATE TABLE IF NOT EXISTS lab_progress (
  user_id INTEGER NOT NULL, lab_id TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, lab_id)
);
CREATE TABLE IF NOT EXISTS kwl_charts (
  user_id INTEGER NOT NULL, subject_id TEXT NOT NULL,
  know TEXT NOT NULL DEFAULT '', want TEXT NOT NULL DEFAULT '',
  learned TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, subject_id)
);
CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS email_verifications (
  user_id INTEGER PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS totp_login_challenges (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hackathon_attempts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  mode TEXT NOT NULL,
  week_key TEXT NOT NULL,
  scored INTEGER NOT NULL DEFAULT 1,
  duration_sec INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deadline_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  score INTEGER,
  correct_count INTEGER,
  elapsed_sec INTEGER,
  time_up INTEGER NOT NULL DEFAULT 0,
  answers TEXT,
  hints TEXT NOT NULL DEFAULT '[]',
  checks TEXT NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hackathon_one_scored
  ON hackathon_attempts (user_id, mode, week_key) WHERE scored = 1;
CREATE INDEX IF NOT EXISTS idx_hackathon_leaderboard
  ON hackathon_attempts (mode, week_key, scored, score);
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  question_keys TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON quiz_attempts (user_id, kind, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON auth_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON lesson_progress (user_id);
`;

export async function migrate(db: Db): Promise<void> {
  for (const statement of MIGRATION_SQL.split(/;\s*\n/)) {
    const trimmed = statement.trim();
    if (trimmed) await db.query(trimmed);
  }
  // Email verification + 2FA columns (added 2026-12-24).
  await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`);
  await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT`);
  await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_pending_enc TEXT`);
  await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled_at TIMESTAMPTZ`);
  // Grandfather users who registered before email verification existed.
  // Runs exactly once (flag row), so new unverified users are never auto-verified on restart.
  const flag = await db.query(
    "SELECT name FROM schema_migrations WHERE name = 'email_verified_grandfather_v1'");
  if (!flag.rows.length) {
    await db.query(
      "UPDATE users SET email_verified_at = COALESCE(created_at, now()) WHERE email_verified_at IS NULL");
    await db.query(
      "INSERT INTO schema_migrations (name) VALUES ('email_verified_grandfather_v1') ON CONFLICT DO NOTHING");
  }
}

/** Production database: Neon (or any Postgres) via DATABASE_URL. */
export function connectDb(databaseUrl: string): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: /neon\.tech|render\.com|amazonaws\.com|supabase\.co/.test(databaseUrl)
      ? { rejectUnauthorized: false }
      : undefined,
    max: 5,
  });
  const db: Db = {
    async query(sql, params = []) {
      const res = await pool.query(sql, params as any[]);
      return { rows: res.rows };
    },
  };
  return { db, pool };
}

/** Test-only in-memory Postgres (PGlite). Never used in production. */
export async function connectTestDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const lite = new PGlite();
  const db: Db = {
    async query(sql, params = []) {
      const res: any = await lite.query(sql, params as any[]);
      return { rows: res.rows };
    },
  };
  await migrate(db);
  return db;
}
