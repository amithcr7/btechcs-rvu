import type { Db } from "./db";
import subjectsA from "../../content-parts/subjects-a.json";
import subjectsB from "../../content-parts/subjects-b.json";
import subjectsC from "../../content-parts/subjects-c.json";
import extra from "../../shared/extra.json";

export const SUBJECTS: any[] = [...(subjectsA as any[]), ...(subjectsB as any[]), ...(subjectsC as any[])];
const LESSON_INDEX = new Map<string, { subject: any; module: any; index: number }>();
for (const s of SUBJECTS) s.modules.forEach((m: any, i: number) => LESSON_INDEX.set(m.id, { subject: s, module: m, index: i }));

const ITERATIONS = Number(process.env.PBKDF2_ITERATIONS || 600000);
const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf as any)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));

async function hashSecret(secret: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256);
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(bits)}`;
}
async function verifySecret(secret: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(parts[2]), iterations }, key, 256);
  const a = toHex(bits), b = parts[3];
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function sha256(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
function newRecoveryCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = () => chars[crypto.getRandomValues(new Uint8Array(1))[0] % chars.length];
  const group = () => Array.from({ length: 4 }, pick).join("");
  return `${group()}-${group()}-${group()}`;
}
const today = () => new Date().toISOString().slice(0, 10);

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...headers } });
}
const err = (message: string, status = 400) => json({ ok: false, error: message }, status);

function publicContent() {
  return {
    subjects: SUBJECTS.map((s) => ({
      ...s,
      quiz: s.quiz.map((q: any) => ({ q: q.q, options: q.options })),
    })),
    alternateCourses: (extra as any).alternateCourses,
    studyPlan: (extra as any).studyPlan,
    marksRule: (extra as any).marksRule,
  };
}

export function createApp(db: Db) {
  async function currentUser(req: Request) {
    const cookie = req.headers.get("cookie") || "";
    const match = cookie.match(/(?:^|;\s*)session=([a-f0-9]{64})/);
    if (!match) return null;
    const tokenHash = await sha256(match[1]);
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, u.pace_hours FROM auth_sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`, [tokenHash]);
    return rows[0] || null;
  }
  async function startSession(userId: number): Promise<string> {
    const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
    const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await db.query("INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)",
      [await sha256(token), userId, expires]);
    return token;
  }
  const sessionCookie = (token: string) =>
    `session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 24 * 3600}` +
    (process.env.NODE_ENV === "production" ? "; Secure" : "");

  async function checkLock(table: string, email: string): Promise<boolean> {
    const { rows } = await db.query(`SELECT locked_until FROM ${table} WHERE email_hash = $1`, [await sha256(email)]);
    return !!(rows[0]?.locked_until && new Date(rows[0].locked_until) > new Date());
  }
  async function recordFail(table: string, email: string) {
    const hash = await sha256(email);
    const { rows } = await db.query(
      `INSERT INTO ${table} (email_hash, fails, updated_at) VALUES ($1, 1, now())
       ON CONFLICT (email_hash) DO UPDATE SET fails = ${table}.fails + 1, updated_at = now()
       RETURNING fails`, [hash]);
    if (rows[0].fails >= 5) {
      await db.query(`UPDATE ${table} SET locked_until = now() + interval '15 minutes', fails = 0 WHERE email_hash = $1`, [hash]);
    }
  }
  async function clearFails(table: string, email: string) {
    await db.query(`DELETE FROM ${table} WHERE email_hash = $1`, [await sha256(email)]);
  }
  async function awardXp(userId: number, key: string, xp: number) {
    await db.query("INSERT INTO xp_events (user_id, event_key, xp) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
      [userId, key, xp]);
  }
  async function markActivity(userId: number) {
    await db.query("INSERT INTO activity_days (user_id, day) VALUES ($1,$2) ON CONFLICT DO NOTHING", [userId, today()]);
  }

  async function stateFor(user: any) {
    const progress = await db.query("SELECT lesson_id, done FROM lesson_progress WHERE user_id = $1", [user.id]);
    const quizzes = await db.query("SELECT subject_id, best_score, total, attempts FROM quiz_results WHERE user_id = $1", [user.id]);
    const xp = await db.query("SELECT COALESCE(SUM(xp),0)::int AS total FROM xp_events WHERE user_id = $1", [user.id]);
    const days = await db.query("SELECT day FROM activity_days WHERE user_id = $1 ORDER BY day DESC", [user.id]);
    const daily = await db.query(
      "SELECT correct, total FROM daily_challenges WHERE user_id = $1 AND challenge_date = $2", [user.id, today()]);
    const daySet = new Set(days.rows.map((r: any) => String(r.day).slice(0, 10)));
    let streak = 0;
    const cursor = new Date();
    if (!daySet.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
    while (daySet.has(cursor.toISOString().slice(0, 10))) { streak++; cursor.setDate(cursor.getDate() - 1); }
    return {
      user: { id: user.id, name: user.name, email: user.email, paceHours: user.pace_hours },
      progress: Object.fromEntries(progress.rows.map((r: any) => [r.lesson_id, !!r.done])),
      quizzes: Object.fromEntries(quizzes.rows.map((r: any) => [r.subject_id, { best: r.best_score, total: r.total, attempts: r.attempts }])),
      xp: xp.rows[0].total,
      streak,
      dailyDone: daily.rows[0] ? { correct: daily.rows[0].correct, total: daily.rows[0].total } : null,
    };
  }

  return async function handle(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    const body = async () => { try { return await req.json(); } catch { return {}; } };

    if (path === "/healthz") {
      try { await db.query("SELECT 1"); return json({ ok: true }); }
      catch { return json({ ok: false }, 503); }
    }
    if (path === "/api/content" && req.method === "GET") return json({ ok: true, ...publicContent() });

    if (path === "/api/auth/register" && req.method === "POST") {
      const { name, email, password, paceHours } = await body();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!String(name || "").trim()) return err("Please enter your name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return err("Please enter a valid email.");
      if (String(password || "").length < 8) return err("Password must be at least 8 characters.");
      const pace = [1, 2, 3].includes(Number(paceHours)) ? Number(paceHours) : 3;
      const recoveryCode = newRecoveryCode();
      try {
        const { rows } = await db.query(
          `INSERT INTO users (name, email, password_hash, recovery_code_hash, pace_hours)
           VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, pace_hours`,
          [String(name).trim(), cleanEmail, await hashSecret(String(password)), await hashSecret(recoveryCode), pace]);
        const token = await startSession(rows[0].id);
        await markActivity(rows[0].id);
        return json({ ok: true, user: { id: rows[0].id, name: rows[0].name, email: rows[0].email, paceHours: rows[0].pace_hours }, recoveryCode },
          201, { "set-cookie": sessionCookie(token) });
      } catch (e: any) {
        if (String(e?.message || e).includes("unique") || String(e?.code) === "23505")
          return err("This email is already registered. Please login.", 409);
        throw e;
      }
    }

    if (path === "/api/auth/login" && req.method === "POST") {
      const { email, password } = await body();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (await checkLock("login_attempts", cleanEmail))
        return err("Too many wrong tries. Wait 15 minutes and try again.", 429);
      const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [cleanEmail]);
      const user = rows[0];
      if (!user || !(await verifySecret(String(password || ""), user.password_hash))) {
        await recordFail("login_attempts", cleanEmail);
        return err("Wrong email or password.", 401);
      }
      await clearFails("login_attempts", cleanEmail);
      const token = await startSession(user.id);
      await markActivity(user.id);
      return json({ ok: true, user: { id: user.id, name: user.name, email: user.email, paceHours: user.pace_hours } },
        200, { "set-cookie": sessionCookie(token) });
    }

    if (path === "/api/auth/reset" && req.method === "POST") {
      const { email, recoveryCode, newPassword } = await body();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (String(newPassword || "").length < 8) return err("New password must be at least 8 characters.");
      if (await checkLock("reset_attempts", cleanEmail))
        return err("Too many wrong tries. Wait 15 minutes and try again.", 429);
      const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [cleanEmail]);
      const user = rows[0];
      const code = String(recoveryCode || "").trim().toUpperCase();
      if (!user || !(await verifySecret(code, user.recovery_code_hash))) {
        await recordFail("reset_attempts", cleanEmail);
        return err("Wrong email or recovery code.", 401);
      }
      await clearFails("reset_attempts", cleanEmail);
      const nextCode = newRecoveryCode();
      await db.query("UPDATE users SET password_hash = $1, recovery_code_hash = $2 WHERE id = $3",
        [await hashSecret(String(newPassword)), await hashSecret(nextCode), user.id]);
      await db.query("DELETE FROM auth_sessions WHERE user_id = $1", [user.id]);
      return json({ ok: true, recoveryCode: nextCode, message: "Password changed. Save your new recovery code." });
    }

    const user = await currentUser(req);
    if (path === "/api/me" && req.method === "GET") {
      if (!user) return err("Not logged in.", 401);
      return json({ ok: true, ...(await stateFor(user)) });
    }
    if (!user) return err("Please login first.", 401);

    if (path === "/api/auth/logout" && req.method === "POST") {
      const match = (req.headers.get("cookie") || "").match(/(?:^|;\s*)session=([a-f0-9]{64})/);
      if (match) await db.query("DELETE FROM auth_sessions WHERE token_hash = $1", [await sha256(match[1])]);
      return json({ ok: true }, 200, { "set-cookie": "session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0" });
    }
    if (path === "/api/settings" && req.method === "POST") {
      const { paceHours, name } = await body();
      if ([1, 2, 3].includes(Number(paceHours)))
        await db.query("UPDATE users SET pace_hours = $1 WHERE id = $2", [Number(paceHours), user.id]);
      if (String(name || "").trim())
        await db.query("UPDATE users SET name = $1 WHERE id = $2", [String(name).trim(), user.id]);
      const fresh = await currentUser(req);
      return json({ ok: true, ...(await stateFor(fresh)) });
    }
    if (path === "/api/auth/recovery/regenerate" && req.method === "POST") {
      const code = newRecoveryCode();
      await db.query("UPDATE users SET recovery_code_hash = $1 WHERE id = $2", [await hashSecret(code), user.id]);
      return json({ ok: true, recoveryCode: code });
    }
    if (path === "/api/progress" && req.method === "POST") {
      const { lessonId, done } = await body();
      const entry = LESSON_INDEX.get(String(lessonId));
      if (!entry) return err("Lesson not found.", 404);
      if (done && entry.index > 0) {
        const prev = entry.subject.modules[entry.index - 1];
        const { rows } = await db.query(
          "SELECT done FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2", [user.id, prev.id]);
        if (!rows[0]?.done) return err("Finish the previous module first. Modules unlock in order.", 403);
      }
      await db.query(
        `INSERT INTO lesson_progress (user_id, lesson_id, done, updated_at) VALUES ($1,$2,$3,now())
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET done = EXCLUDED.done, updated_at = now()`,
        [user.id, entry.module.id, done ? 1 : 0]);
      if (done) { await awardXp(user.id, `lesson:${entry.module.id}`, 50); await markActivity(user.id); }
      return json({ ok: true, ...(await stateFor(user)) });
    }
    if (path === "/api/quiz" && req.method === "POST") {
      const { subjectId, answers } = await body();
      const subject = SUBJECTS.find((s) => s.id === subjectId);
      if (!subject) return err("Subject not found.", 404);
      const list = Array.isArray(answers) ? answers : [];
      let score = 0;
      const results = subject.quiz.map((q: any, i: number) => {
        const correct = Number(list[i]) === q.answer;
        if (correct) score++;
        return { correct, answer: q.answer, explain: q.explain };
      });
      const prev = await db.query("SELECT best_score FROM quiz_results WHERE user_id = $1 AND subject_id = $2", [user.id, subject.id]);
      const prevBest = prev.rows[0]?.best_score || 0;
      await db.query(
        `INSERT INTO quiz_results (user_id, subject_id, best_score, total, attempts, updated_at)
         VALUES ($1,$2,$3,$4,1,now())
         ON CONFLICT (user_id, subject_id) DO UPDATE SET
           best_score = GREATEST(quiz_results.best_score, EXCLUDED.best_score),
           total = EXCLUDED.total, attempts = quiz_results.attempts + 1, updated_at = now()`,
        [user.id, subject.id, score, subject.quiz.length]);
      if (score > prevBest) await awardXp(user.id, `quiz:${subject.id}:${score}`, (score - prevBest) * 10);
      await markActivity(user.id);
      return json({ ok: true, score, total: subject.quiz.length, results, ...(await stateFor(user)) });
    }
    if (path === "/api/daily" && req.method === "POST") {
      const { answers } = await body();
      const list = Array.isArray(answers) ? answers : [];
      let correct = 0;
      const results = list.map((a: any) => {
        const subject = SUBJECTS.find((s) => s.id === a?.subjectId);
        const q = subject?.quiz?.[Number(a?.qIndex)];
        const ok = !!q && Number(a?.choice) === q.answer;
        if (ok) correct++;
        return { correct: ok, answer: q?.answer, explain: q?.explain };
      });
      const inserted = await db.query(
        `INSERT INTO daily_challenges (user_id, challenge_date, correct, total) VALUES ($1,$2,$3,$4)
         ON CONFLICT DO NOTHING RETURNING user_id`, [user.id, today(), correct, list.length || 5]);
      if (inserted.rows.length) await awardXp(user.id, `daily:${today()}`, 20);
      await markActivity(user.id);
      return json({ ok: true, correct, total: list.length, results, ...(await stateFor(user)) });
    }
    return err("Not found.", 404);
  };
}
