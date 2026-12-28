import type { Db } from "./db";
import subjectsA from "../../content-parts/subjects-a.json";
import subjectsB from "../../content-parts/subjects-b.json";
import subjectsC from "../../content-parts/subjects-c.json";
import subjectsD from "../../content-parts/subjects-d.json";
import extra from "../../shared/extra.json";
import { buildLabs, LAB_XP, REQUIRED_LAB_SUBJECT_IDS, checkLabTerminal } from "./labs";
import { buildSubjectNotesPdf } from "./notes";
import { REFERENCES } from "./references";
import { VIDEOS, FORMULAS, CODING, PYQ_LINKS, PYQ_PRACTICE, PYQ_ARCHIVE, tutorOffline } from "./features";
import { checkCodingChallenge } from "./code-check";
import { istWeekKey, weeklyQuestions, scoreWeekly, xpForHackathonScore,
  PRO_CHALLENGES, publicProChallenges, checkProChallenge, proAnswerCorrect,
  WEEKLY_DURATION_SEC, PRO_DURATIONS_MIN, HINT_COST, PRO_CHECK_LIMIT,
  DEADLINE_GRACE_SEC } from "./hackathon";
import { DSA_EXAMPLES } from "./dsa-examples";
import { MATHS_PRACTICE } from "./maths-practice";
import { brevoConfig, newEmailCode, sendVerificationEmail, newTotpSecret, verifyTotp,
  totpOtpauthUrl, totpQrSvg, encryptSecret, decryptSecret } from "./auth-security";

export const SUBJECTS: any[] = [...(subjectsA as any[]), ...(subjectsB as any[]), ...(subjectsC as any[]), ...(subjectsD as any[])];
// DSA: algorithm + example C code + output after every concept (25 concepts).
for (const s of SUBJECTS) if (s.id === "data-structures")
  for (const m of s.modules) for (const c of m.concepts)
    if (DSA_EXAMPLES[c.term]) Object.assign(c, DSA_EXAMPLES[c.term]);
// Maths: 45 practice questions (Easy/Medium/Hard) with solutions, short notes.
for (const s of SUBJECTS) if (s.id === "linear-algebra")
  for (const m of s.modules) m.mathsPractice = MATHS_PRACTICE[m.id] || [];
export const LABS = buildLabs(SUBJECTS);
const LAB_INDEX = new Map(LABS.map((l:any)=>[l.id,l]));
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
// All student-facing days (daily challenge, streak, tutor quota, mock XP)
// follow Asia/Kolkata, not UTC: the day flips at 00:00 IST, not 05:30 IST.
const istDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const today = () => istDay();
function streakFromDays(daySet: Set<string>): number {
  let streak = 0;
  const cursor = new Date();
  if (!daySet.has(istDay(cursor))) cursor.setTime(cursor.getTime() - 86400000);
  while (daySet.has(istDay(cursor))) { streak++; cursor.setTime(cursor.getTime() - 86400000); }
  return streak;
}

export function adminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS?.trim() || "amithp1529@gmail.com";
  return new Set(raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
}
export const isAdminUser = (user: any) => !!user && adminEmails().has(String(user.email || "").trim().toLowerCase());
// The owner's account (same ADMIN_EMAILS list that gates admin access) is the
// "Master ID": shown with a Master ID badge, never counted as a normal
// student. Master status is decided here on the server only; the client
// renders the badge from the isMaster/role flag, never from an email.
export const isMasterUser = isAdminUser;
export const roleOf = (user: any) => (isMasterUser(user) ? "master" : "student");

export const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https://i.ytimg.com; frame-src https://www.youtube-nocookie.com; " +
    "connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};
function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...SECURITY_HEADERS, ...headers } });
}
const err = (message: string, status = 400) => json({ ok: false, error: message }, status);

function publicContent() {
  return {
    subjects: SUBJECTS.map((s) => ({
      ...s,
      labs: REQUIRED_LAB_SUBJECT_IDS.has(s.id) ? (s.labs || []) : [],
      quiz: s.quiz.map((q: any) => ({ q: q.q, options: q.options })),
    })),
    videos: VIDEOS,
    references: REFERENCES,
    labs: LABS.map((l:any)=>({...l, terminal:{...l.terminal, checks:undefined}})),
    pyqLinks: PYQ_LINKS,
    pyqArchive: PYQ_ARCHIVE,
    formulas: FORMULAS,
    coding: CODING.map(({checks, ...c}) => c),
    alternateCourses: (extra as any).alternateCourses,
    studyPlan: (extra as any).studyPlan,
    marksRule: (extra as any).marksRule,
  };
}

// Minimal logged-out landing metadata only: subject names/codes for the
// login/register page. No lessons, labs, quiz questions, or answers —
// full content and notes PDFs are login-only (Amith's decision 2026-12-28).
function publicMeta() {
  return {
    subjects: SUBJECTS.map((s) => ({
      id: s.id, name: s.name, code: s.code, credits: s.credits,
      icon: s.icon, note: s.note || null, overview: s.overview,
      modules: s.modules.map((m: any) => ({ id: m.id, title: m.title })),
    })),
    videos: [], references: {}, labs: [], pyqLinks: [], pyqArchive: "",
    formulas: [], coding: [], alternateCourses: [], studyPlan: null,
    marksRule: (extra as any).marksRule,
  };
}

export function createApp(db: Db, opts: { sendVerificationEmail?: (email: string, code: string) => Promise<void> } = {}) {
  // In-memory rate limits (single free instance). Stops scripted signups
  // from spamming accounts / burning the Brevo free email quota.
  const rateBuckets = new Map<string, number[]>();
  function rateLimited(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (hits.length >= limit) { rateBuckets.set(key, hits); return true; }
    hits.push(now); rateBuckets.set(key, hits);
    if (rateBuckets.size > 5000) rateBuckets.clear();
    return false;
  }
  const clientIp = (req: Request) =>
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    req.headers.get("cf-connecting-ip") || "unknown";
  async function currentUser(req: Request) {
    const cookie = req.headers.get("cookie") || "";
    const match = cookie.match(/(?:^|;\s*)session=([a-f0-9]{64})/);
    if (!match) return null;
    const tokenHash = await sha256(match[1]);
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, u.pace_hours, u.email_verified_at, u.totp_enabled_at FROM auth_sessions s JOIN users u ON u.id = s.user_id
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
  // Email verification is enforced only when Brevo is configured, so new
  // signups are never locked out before BREVO_API_KEY/BREVO_SENDER_EMAIL are
  // set in Render. Once set, unverified users must verify before full access.
  const emailEnforced = () => !!brevoConfig() || !!opts.sendVerificationEmail;
  const publicUser = (u: any) => ({
    id: u.id, name: u.name, email: u.email, paceHours: u.pace_hours, isAdmin: isAdminUser(u),
    isMaster: isMasterUser(u), role: roleOf(u),
    emailVerified: !!u.email_verified_at, emailVerificationEnforced: emailEnforced(),
    totpEnabled: !!u.totp_enabled_at,
  });
  async function issueVerificationCode(user: any): Promise<{ sent: boolean; message: string }> {
    if (!emailEnforced())
      return { sent: false, message: "Email verification is not set up yet on the server. You can use the website now; verify later from Profile when it is ready." };
    const existing = await db.query("SELECT * FROM email_verifications WHERE user_id = $1", [user.id]);
    const row = existing.rows[0];
    const now = Date.now();
    if (row) {
      const windowAge = now - new Date(row.window_start).getTime();
      if (windowAge < 3600_000 && row.sent_count >= 5)
        throw Object.assign(new Error("Too many codes sent. Wait 1 hour and try Resend again."), { status: 429 });
      if (now - new Date(row.last_sent_at).getTime() < 60_000)
        throw Object.assign(new Error("Please wait 1 minute before asking for a new code."), { status: 429 });
    }
    const code = newEmailCode();
    const expires = new Date(now + 10 * 60_000).toISOString();
    const inWindow = row && now - new Date(row.window_start).getTime() < 3600_000;
    await db.query(
      `INSERT INTO email_verifications (user_id, code_hash, expires_at, attempts, sent_count, window_start, last_sent_at)
       VALUES ($1,$2,$3,0,1,now(),now())
       ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
         attempts = 0, sent_count = $4, window_start = $5, last_sent_at = now()`,
      [user.id, await sha256(code), expires, inWindow ? row.sent_count + 1 : 1,
       inWindow ? new Date(row.window_start).toISOString() : new Date(now).toISOString()]);
    try {
      await (opts.sendVerificationEmail || sendVerificationEmail)(user.email, code);
    } catch (e: any) {
      return { sent: false, message: e?.message || "We could not send the email right now. Try Resend in a few minutes." };
    }
    return { sent: true, message: "We sent a 6-digit code to your email. It works for 10 minutes." };
  }
  async function awardXp(userId: number, key: string, xp: number) {
    await db.query("INSERT INTO xp_events (user_id, event_key, xp) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
      [userId, key, xp]);
  }
  async function markActivity(userId: number) {
    await db.query("INSERT INTO activity_days (user_id, day) VALUES ($1,$2) ON CONFLICT DO NOTHING", [userId, today()]);
  }

  // Hackathon summary for badges/home: scored attempts only, practice excluded.
  async function hackathonSummary(userId: number) {
    const { rows } = await db.query(
      `SELECT mode, week_key, score FROM hackathon_attempts
       WHERE user_id = $1 AND scored = 1 AND submitted_at IS NOT NULL`, [userId]);
    const weekKey = istWeekKey();
    const best = (mode: string) => rows.filter((r: any) => r.mode === mode)
      .reduce((m: number, r: any) => Math.max(m, r.score || 0), 0);
    const doneThisWeek = (mode: string) =>
      rows.some((r: any) => r.mode === mode && r.week_key === weekKey);
    return {
      weekKey, scoredCount: rows.length,
      weeklyBest: best("weekly"), proBest: best("pro"),
      weeklyDoneThisWeek: doneThisWeek("weekly"), proDoneThisWeek: doneThisWeek("pro"),
    };
  }

  async function stateFor(user: any) {
    const progress = await db.query("SELECT lesson_id, done FROM lesson_progress WHERE user_id = $1", [user.id]);
    const quizzes = await db.query("SELECT subject_id, best_score, total, attempts FROM quiz_results WHERE user_id = $1", [user.id]);
    const xp = await db.query("SELECT COALESCE(SUM(xp),0)::int AS total FROM xp_events WHERE user_id = $1", [user.id]);
    const days = await db.query("SELECT day FROM activity_days WHERE user_id = $1 ORDER BY day DESC", [user.id]);
    const tutor = await db.query("SELECT count FROM tutor_usage WHERE user_id = $1 AND day = $2", [user.id, today()]).catch(()=>({rows:[]}));
    const labRows = await db.query("SELECT lab_id FROM lab_progress WHERE user_id = $1 AND done = 1", [user.id]).catch(()=>({rows:[]}));
    const codeXp = await db.query("SELECT event_key FROM xp_events WHERE user_id = $1 AND event_key LIKE 'code:%'", [user.id]);
    const mock = await db.query("SELECT subject_id, best_score, total, attempts FROM mock_results WHERE user_id = $1", [user.id]).catch(()=>({rows:[]}));
    const daily = await db.query(
      "SELECT correct, total FROM daily_challenges WHERE user_id = $1 AND challenge_date = $2", [user.id, today()]);
    const kwlRows = await db.query(
      "SELECT subject_id, know, want, learned FROM kwl_charts WHERE user_id = $1", [user.id]).catch(()=>({rows:[]}));
    const daySet = new Set(days.rows.map((r: any) => String(r.day).slice(0, 10)));
    const streak = streakFromDays(daySet);
    return {
      user: publicUser(user),
      progress: Object.fromEntries(progress.rows.map((r: any) => [r.lesson_id, !!r.done])),
      quizzes: Object.fromEntries(quizzes.rows.map((r: any) => [r.subject_id, { best: r.best_score, total: r.total, attempts: r.attempts }])),
      xp: xp.rows[0].total,
      streak,
      dailyDone: daily.rows[0] ? { correct: daily.rows[0].correct, total: daily.rows[0].total } : null,
      tutorUsedToday: tutor.rows[0]?.count || 0,
      labsDone: labRows.rows.map((r:any)=>r.lab_id).filter((id:string)=>LAB_INDEX.has(id)),
      codeDone: codeXp.rows.map((r:any)=>String(r.event_key).slice(5)),
      mockBest: Object.fromEntries(mock.rows.map((r:any)=>[r.subject_id,{best:r.best_score,total:r.total,attempts:r.attempts}])),
      kwl: Object.fromEntries(kwlRows.rows
        .filter((r:any)=>SUBJECTS.some((s:any)=>s.id===r.subject_id))
        .map((r:any)=>[r.subject_id,{know:r.know||"",want:r.want||"",learned:r.learned||""}])),
      hackathon: await hackathonSummary(user.id).catch(() => null),
    };
  }

  async function adminUsers() {
    const lessonIds = [...LESSON_INDEX.keys()];
    const labIds = LABS.map((l: any) => l.id);
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, u.created_at AS joined_at, u.email_verified_at, u.totp_enabled_at,
         COALESCE(x.xp, 0)::int AS xp,
         COALESCE(lp.lessons_done, 0)::int AS lessons_done,
         COALESCE(bp.labs_done, 0)::int AS labs_done,
         GREATEST(
           u.created_at,
           COALESCE(s.last_session, u.created_at),
           COALESCE(lp.last_lesson, u.created_at),
           COALESCE(bp.last_lab, u.created_at),
           COALESCE(x.last_xp, u.created_at),
           COALESCE(q.last_quiz, u.created_at),
           COALESCE(m.last_mock, u.created_at),
           COALESCE(a.last_day, u.created_at)
         ) AS last_activity_at
       FROM users u
       LEFT JOIN (SELECT user_id, SUM(xp) AS xp, MAX(created_at) AS last_xp FROM xp_events GROUP BY user_id) x ON x.user_id = u.id
       LEFT JOIN (SELECT user_id, COUNT(*) FILTER (WHERE done = 1 AND lesson_id = ANY($1::text[])) AS lessons_done,
                         MAX(updated_at) AS last_lesson FROM lesson_progress GROUP BY user_id) lp ON lp.user_id = u.id
       LEFT JOIN (SELECT user_id, COUNT(*) FILTER (WHERE done = 1 AND lab_id = ANY($2::text[])) AS labs_done,
                         MAX(updated_at) AS last_lab FROM lab_progress GROUP BY user_id) bp ON bp.user_id = u.id
       LEFT JOIN (SELECT user_id, MAX(created_at) AS last_session FROM auth_sessions GROUP BY user_id) s ON s.user_id = u.id
       LEFT JOIN (SELECT user_id, MAX(updated_at) AS last_quiz FROM quiz_results GROUP BY user_id) q ON q.user_id = u.id
       LEFT JOIN (SELECT user_id, MAX(updated_at) AS last_mock FROM mock_results GROUP BY user_id) m ON m.user_id = u.id
       LEFT JOIN (SELECT user_id, MAX(day)::timestamp AS last_day FROM activity_days GROUP BY user_id) a ON a.user_id = u.id
       ORDER BY u.created_at ASC, u.id ASC`,
      [lessonIds, labIds]);
    const days = await db.query("SELECT user_id, day FROM activity_days ORDER BY day DESC");
    const daysByUser = new Map<number, Set<string>>();
    for (const r of days.rows) {
      if (!daysByUser.has(r.user_id)) daysByUser.set(r.user_id, new Set());
      daysByUser.get(r.user_id)!.add(String(r.day).slice(0, 10));
    }
    const streakFor = (userId: number) => {
      return streakFromDays(daysByUser.get(userId) || new Set<string>());
    };
    const iso = (v: any) => (v ? new Date(v).toISOString() : null);
    return rows.map((r: any) => ({
      id: r.id, name: r.name, email: r.email,
      isMaster: isMasterUser(r), role: roleOf(r),
      joinedAt: iso(r.joined_at), lastActivityAt: iso(r.last_activity_at),
      xp: r.xp, lessonsDone: r.lessons_done, labsDone: r.labs_done,
      emailVerified: !!r.email_verified_at, totpEnabled: !!r.totp_enabled_at,
      streak: streakFor(r.id),
    }));
  }

  // Server-issued question sets for Daily/Mock/PYQ: the server picks the
  // questions, stores the set, and scores only that set on submit. Clients
  // cannot farm XP by submitting 1 known question or duplicates.
  async function issueAttempt(userId: number, kind: string, subjectKey: string, keys: string[]) {
    const { rows } = await db.query(
      `INSERT INTO quiz_attempts (user_id, kind, subject_key, question_keys)
       VALUES ($1,$2,$3,$4) RETURNING id`, [userId, kind, subjectKey, JSON.stringify(keys)]);
    return rows[0].id as number;
  }
  async function claimAttempt(userId: number, kind: string, attemptId: any) {
    const id = Number(attemptId);
    if (!Number.isInteger(id) || id <= 0) return null;
    const { rows } = await db.query(
      `UPDATE quiz_attempts SET submitted_at = now()
       WHERE id = $1 AND user_id = $2 AND kind = $3 AND submitted_at IS NULL
         AND created_at > now() - interval '2 hours'
       RETURNING *`, [id, userId, kind]);
    if (!rows[0]) return null;
    let keys: string[] = [];
    try { keys = JSON.parse(rows[0].question_keys || "[]"); } catch {}
    return { ...rows[0], keys };
  }
  const shuffle = <T,>(arr: T[]) => arr.sort(() => Math.random() - 0.5);

  return async function handle(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    const body = async () => { try { return await req.json(); } catch { return {}; } };

    if (path === "/healthz") {
      try { await db.query("SELECT 1"); return json({ ok: true }); }
      catch { return json({ ok: false }, 503); }
    }
    if (path === "/api/public-meta" && (req.method === "GET" || req.method === "HEAD"))
      return json({ ok: true, ...publicMeta() });

    if (path === "/api/notes.pdf" && (req.method === "GET" || req.method === "HEAD")) {
      // Separate notes per subject now; the combined all-subjects PDF is gone.
      return json({ ok: false, error: "Notes are now separate for each subject. Login and download from the subject page (/api/notes/<subjectId>.pdf).",
        subjects: SUBJECTS.map((s:any)=>({ id: s.id, name: s.name, url: `/api/notes/${s.id}.pdf` })) }, 404);
    }

    if (path === "/api/auth/register" && req.method === "POST") {
      const { name, email, password, paceHours } = await body();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (rateLimited(`register:ip:${clientIp(req)}`, 10, 3600_000) ||
          rateLimited(`register:email:${cleanEmail}`, 5, 3600_000))
        return err("Too many accounts created from here. Please wait 1 hour and try again.", 429);
      if (!String(name || "").trim()) return err("Please enter your name.");
      if (String(name).trim().length > 80) return err("Please keep your name under 80 characters.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return err("Please enter a valid email.");
      if (String(password || "").length < 8) return err("Password must be at least 8 characters.");
      const pace = [1, 2, 3].includes(Number(paceHours)) ? Number(paceHours) : 3;
      const recoveryCode = newRecoveryCode();
      try {
        const { rows } = await db.query(
          `INSERT INTO users (name, email, password_hash, recovery_code_hash, pace_hours)
           VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, pace_hours, email_verified_at, totp_enabled_at`,
          [String(name).trim(), cleanEmail, await hashSecret(String(password)), await hashSecret(recoveryCode), pace]);
        const token = await startSession(rows[0].id);
        await markActivity(rows[0].id);
        let verification = { sent: false, message: "" };
        try { verification = await issueVerificationCode(rows[0]); } catch (e: any) { verification = { sent: false, message: e?.message || "" }; }
        return json({ ok: true, user: publicUser(rows[0]), recoveryCode,
            needsEmailVerification: emailEnforced(), emailSent: verification.sent, message: verification.message },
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
      if (rateLimited(`login:ip:${clientIp(req)}`, 60, 15 * 60_000))
        return err("Too many login tries from here. Wait 15 minutes and try again.", 429);
      if (await checkLock("login_attempts", cleanEmail))
        return err("Too many wrong tries. Wait 15 minutes and try again.", 429);
      const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [cleanEmail]);
      const user = rows[0];
      if (!user || !(await verifySecret(String(password || ""), user.password_hash))) {
        await recordFail("login_attempts", cleanEmail);
        return err("Wrong email or password.", 401);
      }
      await clearFails("login_attempts", cleanEmail);
      if (user.totp_enabled_at && user.totp_secret_enc) {
        const challenge = toHex(crypto.getRandomValues(new Uint8Array(32)));
        await db.query("DELETE FROM totp_login_challenges WHERE user_id = $1", [user.id]);
        await db.query(
          "INSERT INTO totp_login_challenges (token_hash, user_id, expires_at) VALUES ($1,$2,$3)",
          [await sha256(challenge), user.id, new Date(Date.now() + 5 * 60_000).toISOString()]);
        return json({ ok: true, needsTotp: true, challengeToken: challenge,
          message: "Enter the 6-digit code from your authenticator app." });
      }
      const token = await startSession(user.id);
      await markActivity(user.id);
      return json({ ok: true, user: publicUser(user),
          needsEmailVerification: emailEnforced() && !user.email_verified_at },
        200, { "set-cookie": sessionCookie(token) });
    }

    if (path === "/api/auth/login/totp" && req.method === "POST") {
      const { challengeToken, code } = await body();
      const tokenHash = await sha256(String(challengeToken || ""));
      const { rows } = await db.query(
        `SELECT c.attempts, c.expires_at, u.* FROM totp_login_challenges c
         JOIN users u ON u.id = c.user_id WHERE c.token_hash = $1`, [tokenHash]);
      const row = rows[0];
      if (!row || new Date(row.expires_at) < new Date())
        return err("Login code time finished. Please login again.", 401);
      if (row.attempts >= 5) {
        await db.query("DELETE FROM totp_login_challenges WHERE token_hash = $1", [tokenHash]);
        return err("Too many wrong codes. Please login again.", 429);
      }
      const secret = await decryptSecret(row.totp_secret_enc);
      const cleanCode = String(code || "").trim();
      if (secret && (await verifyTotp(secret, cleanCode))) {
        await db.query("DELETE FROM totp_login_challenges WHERE token_hash = $1", [tokenHash]);
        const token = await startSession(row.id);
        await markActivity(row.id);
        return json({ ok: true, user: publicUser(row),
            needsEmailVerification: emailEnforced() && !row.email_verified_at },
          200, { "set-cookie": sessionCookie(token) });
      }
      // Recovery-code fallback: logs in, turns 2FA off, issues a new recovery code.
      if (await verifySecret(cleanCode.toUpperCase(), row.recovery_code_hash)) {
        await db.query("DELETE FROM totp_login_challenges WHERE token_hash = $1", [tokenHash]);
        const nextCode = newRecoveryCode();
        await db.query(
          "UPDATE users SET totp_secret_enc = NULL, totp_pending_enc = NULL, totp_enabled_at = NULL, recovery_code_hash = $1 WHERE id = $2",
          [await hashSecret(nextCode), row.id]);
        const token = await startSession(row.id);
        await markActivity(row.id);
        return json({ ok: true, user: publicUser({ ...row, totp_enabled_at: null }), recoveryCode: nextCode,
            message: "Recovery code used. 2FA is now OFF. Save your new recovery code and turn 2FA on again from Profile." },
          200, { "set-cookie": sessionCookie(token) });
      }
      await db.query("UPDATE totp_login_challenges SET attempts = attempts + 1 WHERE token_hash = $1", [tokenHash]);
      return err("Wrong code. Check your authenticator app and try again.", 401);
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
    if (path.startsWith("/api/admin/")) {
      if (!isAdminUser(user)) return err("Admin access only.", 403);
      if (path === "/api/admin/users" && req.method === "GET") {
        const users = await adminUsers();
        const masters = users.filter((u: any) => u.isMaster);
        // Total Users = normal students only; the Master ID is reported
        // separately and never counted as a student.
        return json({ ok: true,
          totalUsers: users.length - masters.length,
          masterCount: masters.length,
          masters: masters.map((u: any) => ({ name: u.name })),
          totalLessons: LESSON_INDEX.size, totalLabs: LABS.length, users });
      }
      if (path === "/api/admin/users.csv" && req.method === "GET") {
        const users = await adminUsers();
        const cell = (v: any) => {
          let text = String(v ?? "");
          if (/^[=+\-@]/.test(text)) text = "'" + text;
          return '"' + text.replace(/"/g, '""') + '"';
        };
        const csv = ["Name,Email,Joined,Last Activity,XP,Lessons Done,Labs Done,Streak (days),Role",
          ...users.map((u: any) => [u.name, u.email, u.joinedAt, u.lastActivityAt, u.xp, u.lessonsDone, u.labsDone, u.streak,
            u.isMaster ? "Master ID" : "Student"].map(cell).join(","))].join("\r\n") + "\r\n";
        return new Response(csv, { headers: { ...SECURITY_HEADERS,
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": "attachment; filename=btech-hons-rvu-users.csv",
          "cache-control": "no-store",
        }});
      }
      // Admin-only: reset one student's current-week scored hackathon attempt
      // (for example, a checking/inspection start that should not consume the
      // one scored try). Students cannot reset themselves. Deletes the scored
      // attempt (leaderboard entry goes with it) and reverses its XP award by
      // deleting the stored xp_events row, so total XP never goes negative and
      // a fresh scored attempt can earn XP again under the same key. Badges
      // are derived from submitted scored attempts, so a badge earned only by
      // the deleted attempt disappears automatically.
      if (path === "/api/admin/hackathon/reset" && req.method === "POST") {
        const { email, mode } = await body();
        if (mode !== "weekly" && mode !== "pro")
          return err("Choose Weekly or Pro hackathon to reset.");
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!/^[^\\s@]+@[^\\s@]+\.[^\\s@]+$/.test(cleanEmail))
          return err("Please enter the student's email.");
        const target = (await db.query(
          "SELECT id, name, email FROM users WHERE email = $1", [cleanEmail])).rows[0];
        if (!target) return err("No student found with this email. Nothing was reset.", 404);
        const weekKey = istWeekKey();
        const attempt = (await db.query(
          `SELECT * FROM hackathon_attempts
           WHERE user_id = $1 AND mode = $2 AND week_key = $3 AND scored = 1`,
          [target.id, mode, weekKey])).rows[0];
        if (!attempt)
          return err(`No ${mode === "pro" ? "Pro" : "Weekly"} scored attempt found for this student this week (${weekKey}). Nothing was reset.`, 404);
        await db.query("DELETE FROM hackathon_attempts WHERE id = $1", [attempt.id]);
        const xpRows = (await db.query(
          "DELETE FROM xp_events WHERE user_id = $1 AND event_key = $2 RETURNING xp",
          [target.id, `hackathon:${mode}:${weekKey}`])).rows;
        const xpReversed = xpRows.reduce((a: number, r: any) => a + (r.xp || 0), 0);
        return json({ ok: true, email: target.email, name: target.name, mode, weekKey,
          wasSubmitted: !!attempt.submitted_at, score: attempt.score ?? null, xpReversed,
          message: `Reset done. ${target.name} can start a fresh scored ${mode === "pro" ? "Pro" : "Weekly"} Hackathon this week.` +
            (xpReversed ? ` ${xpReversed} XP from the old attempt was removed.` : "") });
      }
      return err("Not found.", 404);
    }
    if (!user) return err("Please login first.", 401);

    if (path === "/api/auth/email/verify" && req.method === "POST") {
      if (user.email_verified_at) return json({ ok: true, message: "Email already verified ✅", ...(await stateFor(user)) });
      const { code } = await body();
      const { rows } = await db.query("SELECT * FROM email_verifications WHERE user_id = $1", [user.id]);
      const row = rows[0];
      if (!row) return err("No code yet. Tap Resend code first.", 400);
      if (new Date(row.expires_at) < new Date()) return err("Code expired (10 minutes). Tap Resend code for a new one.", 400);
      if (row.attempts >= 5) return err("Too many wrong codes. Tap Resend code for a new one.", 429);
      if ((await sha256(String(code || "").trim())) !== row.code_hash) {
        await db.query("UPDATE email_verifications SET attempts = attempts + 1 WHERE user_id = $1", [user.id]);
        return err("Wrong code. Check your email and try again.", 401);
      }
      await db.query("UPDATE users SET email_verified_at = now() WHERE id = $1", [user.id]);
      await db.query("DELETE FROM email_verifications WHERE user_id = $1", [user.id]);
      const fresh = await currentUser(req);
      return json({ ok: true, message: "Email verified ✅", ...(await stateFor(fresh)) });
    }
    if (path === "/api/auth/email/resend" && req.method === "POST") {
      if (user.email_verified_at) return json({ ok: true, message: "Email already verified ✅" });
      try {
        const r = await issueVerificationCode(user);
        return json({ ok: true, emailSent: r.sent, message: r.message }, r.sent ? 200 : 503);
      } catch (e: any) { return err(e?.message || "Please wait and try again.", e?.status || 429); }
    }
    // Full access gate: unverified new users (when Brevo is configured) can
    // only verify/resend/logout until their email is verified.
    if (emailEnforced() && !user.email_verified_at &&
        !["/api/auth/logout", "/api/auth/email/verify", "/api/auth/email/resend"].includes(path)) {
      return json({ ok: false, code: "email_unverified",
        error: "Please verify your email first. We sent a 6-digit code to " + user.email + "." }, 403);
    }
    // Login-only study material (Amith's decision 2026-12-28): full content
    // and notes PDFs need a logged-in, email-verified student. Unauthenticated
    // requests never reach here (401 above); HEAD is answered like GET.
    if (path === "/api/content" && (req.method === "GET" || req.method === "HEAD"))
      return json({ ok: true, ...publicContent() });
    const notesMatch = path.match(/^\/api\/notes\/([a-z0-9-]+)\.pdf$/);
    if (notesMatch && (req.method === "GET" || req.method === "HEAD")) {
      const subject = SUBJECTS.find((s:any)=>s.id===notesMatch[1]);
      if (!subject) return err("Subject not found. Notes are separate for each subject: /api/notes/<subjectId>.pdf", 404);
      const { pdf } = buildSubjectNotesPdf(subject, FORMULAS as [string, string][], LABS, REFERENCES);
      const bytes = new TextEncoder().encode(pdf);
      // Exact length + no-store: browsers must not guess/retry the download
      // or serve a stale PDF after content updates. Range not supported.
      return new Response(req.method === "HEAD" ? null : bytes,{headers:{
        ...SECURITY_HEADERS,
        "content-type":"application/pdf",
        "content-disposition":`attachment; filename="btech-hons-rvu-${subject.id}-notes.pdf"`,
        "content-length":String(bytes.byteLength),
        "cache-control":"no-store",
        "accept-ranges":"none",
      }});
    }
    if (path === "/api/auth/totp/setup" && req.method === "POST") {
      const { password } = await body();
      const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [user.id]);
      if (!(await verifySecret(String(password || ""), rows[0].password_hash)))
        return err("Wrong password.", 401);
      if (rows[0].totp_enabled_at) return err("2FA is already ON. Turn it off first to set up again.", 409);
      const secret = newTotpSecret();
      await db.query("UPDATE users SET totp_pending_enc = $1 WHERE id = $2",
        [await encryptSecret(secret), user.id]);
      const otpauthUrl = totpOtpauthUrl(user.email, secret);
      return json({ ok: true, secret, otpauthUrl, qrSvg: await totpQrSvg(otpauthUrl),
        message: "Scan the QR code with Google Authenticator / Authy, or type the key manually. Then enter the 6-digit code to turn 2FA ON." });
    }
    if (path === "/api/auth/totp/enable" && req.method === "POST") {
      const { code } = await body();
      const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [user.id]);
      const secret = await decryptSecret(rows[0].totp_pending_enc);
      if (!secret) return err("Start 2FA setup first.", 400);
      if (!(await verifyTotp(secret, String(code || ""))))
        return err("Wrong code. Check your authenticator app and try again.", 401);
      await db.query(
        "UPDATE users SET totp_secret_enc = totp_pending_enc, totp_pending_enc = NULL, totp_enabled_at = now() WHERE id = $1",
        [user.id]);
      const fresh = await currentUser(req);
      return json({ ok: true, message: "2FA is ON ✅ Next login will ask for the app code.", ...(await stateFor(fresh)) });
    }
    if (path === "/api/auth/totp/disable" && req.method === "POST") {
      const { password } = await body();
      const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [user.id]);
      if (!(await verifySecret(String(password || ""), rows[0].password_hash)))
        return err("Wrong password.", 401);
      await db.query(
        "UPDATE users SET totp_secret_enc = NULL, totp_pending_enc = NULL, totp_enabled_at = NULL WHERE id = $1",
        [user.id]);
      const fresh = await currentUser(req);
      return json({ ok: true, message: "2FA is OFF.", ...(await stateFor(fresh)) });
    }

    if (path === "/api/auth/logout" && req.method === "POST") {
      const match = (req.headers.get("cookie") || "").match(/(?:^|;\s*)session=([a-f0-9]{64})/);
      if (match) await db.query("DELETE FROM auth_sessions WHERE token_hash = $1", [await sha256(match[1])]);
      return json({ ok: true }, 200, { "set-cookie": "session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0" });
    }
    if (path === "/api/settings" && req.method === "POST") {
      const { paceHours, name } = await body();
      if ([1, 2, 3].includes(Number(paceHours)))
        await db.query("UPDATE users SET pace_hours = $1 WHERE id = $2", [Number(paceHours), user.id]);
      if (String(name || "").trim().length > 80) return err("Please keep your name under 80 characters.");
      if (String(name || "").trim())
        await db.query("UPDATE users SET name = $1 WHERE id = $2", [String(name).trim(), user.id]);
      const fresh = await currentUser(req);
      return json({ ok: true, ...(await stateFor(fresh)) });
    }
    if (path === "/api/auth/recovery/regenerate" && req.method === "POST") {
      const { password } = await body();
      const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [user.id]);
      if (!(await verifySecret(String(password || ""), rows[0].password_hash)))
        return err("Wrong password. Type your password to make a new recovery code.", 401);
      const code = newRecoveryCode();
      await db.query("UPDATE users SET recovery_code_hash = $1 WHERE id = $2", [await hashSecret(code), user.id]);
      return json({ ok: true, recoveryCode: code });
    }
    if (path === "/api/progress" && req.method === "POST") {
      const { lessonId, done } = await body();
      const entry = LESSON_INDEX.get(String(lessonId));
      if (!entry) return err("Lesson not found.", 404);
      await db.query(
        `INSERT INTO lesson_progress (user_id, lesson_id, done, updated_at) VALUES ($1,$2,$3,now())
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET done = EXCLUDED.done, updated_at = now()`,
        [user.id, entry.module.id, done ? 1 : 0]);
      if (done) { await awardXp(user.id, `lesson:${entry.module.id}`, 50); await markActivity(user.id); }
      return json({ ok: true, ...(await stateFor(user)) });
    }
    if (path === "/api/kwl" && req.method === "POST") {
      const { subjectId, know, want, learned } = await body();
      const subject = SUBJECTS.find((s:any)=>s.id===subjectId);
      if (!subject) return err("Subject not found.", 404);
      const fields = [know, want, learned].map((v:any)=>String(v ?? ""));
      if (fields.some((v:string)=>v.length > 2000))
        return err("Please keep each KWL box under 2000 characters.", 400);
      await db.query(
        `INSERT INTO kwl_charts (user_id, subject_id, know, want, learned, updated_at)
         VALUES ($1,$2,$3,$4,$5,now())
         ON CONFLICT (user_id, subject_id) DO UPDATE
           SET know = EXCLUDED.know, want = EXCLUDED.want,
               learned = EXCLUDED.learned, updated_at = now()`,
        [user.id, subject.id, fields[0], fields[1], fields[2]]);
      return json({ ok: true, subjectId: subject.id,
        kwlEntry: { know: fields[0], want: fields[1], learned: fields[2] },
        ...(await stateFor(user)) });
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
    if (path === "/api/daily/start" && req.method === "POST") {
      // Same 5 questions for everyone today (IST date seed), issued by server.
      const pool = SUBJECTS.flatMap((sub:any)=>sub.quiz.map((q:any,qIndex:number)=>
        ({subjectId:sub.id, subjectName:sub.name, subjectIcon:sub.icon, qIndex, q:q.q, options:q.options})));
      let seed = [...today()].reduce((a,c)=>a*31+c.charCodeAt(0),7);
      const rand = () => { seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
      const picks:any[]=[]; const usedIdx=new Set<number>();
      while (picks.length<5) { const i=Math.floor(rand()*pool.length); if(!usedIdx.has(i)){usedIdx.add(i);picks.push(pool[i]);} }
      const attemptId = await issueAttempt(user.id,"daily",today(),picks.map((x:any)=>x.subjectId+":"+x.qIndex));
      return json({ ok:true, attemptId, date:today(), questions:picks });
    }
    if (path === "/api/daily" && req.method === "POST") {
      const { attemptId, answers } = await body();
      const attempt = await claimAttempt(user.id,"daily",attemptId);
      if (!attempt) return err("Daily challenge expired. Please open Daily Challenge again.", 400);
      const list = Array.isArray(answers) ? answers : [];
      let correct = 0;
      const results = attempt.keys.map((key:string,i:number)=>{
        const [subjectId,qIndex] = key.split(":");
        const subject = SUBJECTS.find((x:any)=>x.id===subjectId);
        const q = subject?.quiz?.[Number(qIndex)];
        const choice = list[i]?.choice ?? list[i];
        const ok = !!q && Number(choice)===q.answer;
        if (ok) correct++;
        return { correct:ok, answer:q?.answer, explain:q?.explain };
      });
      const inserted = await db.query(
        `INSERT INTO daily_challenges (user_id, challenge_date, correct, total) VALUES ($1,$2,$3,$4)
         ON CONFLICT DO NOTHING RETURNING user_id`, [user.id, today(), correct, attempt.keys.length]);
      // XP only for a real completed set with at least 1 correct; empty/0 = no XP.
      if (inserted.rows.length && correct > 0) await awardXp(user.id, `daily:${today()}`, 20);
      await markActivity(user.id);
      return json({ ok:true, correct, total:attempt.keys.length, results, ...(await stateFor(user)) });
    }

    if (path === "/api/labs/check" && req.method === "POST") {
      const { labId, code } = await body();
      if (String(code || "").length > 20000) return err("Code is too long. Please shorten it.", 400);
      const lab = LAB_INDEX.get(String(labId));
      if (!lab) return err("Lab not found.", 404);
      const { checks, passed, output, expected } = checkLabTerminal(lab, String(code || ""));
      if (passed) {
        await db.query(
          `INSERT INTO lab_progress (user_id, lab_id, done, updated_at) VALUES ($1,$2,1,now())
           ON CONFLICT (user_id, lab_id) DO UPDATE SET done = 1, updated_at = now()`,
          [user.id, lab.id]);
        await awardXp(user.id, `lab:${lab.id}`, LAB_XP); await markActivity(user.id);
      }
      return json({ ok:true, passed, checks, output, expected,
        hint: passed ? `🎉 Lab passed! Marked complete, +${LAB_XP} XP (once per lab).` : "Missing steps are marked ❌. Fix those lines and Run / Check again. Hint: " + lab.terminal.hint,
        ...(await stateFor(user)) });
    }
    if (path === "/api/labs/complete" && req.method === "POST") {
      const { labId, done } = await body();
      const lab = LAB_INDEX.get(String(labId));
      if (!lab) return err("Lab not found.", 404);
      await db.query(
        `INSERT INTO lab_progress (user_id, lab_id, done, updated_at) VALUES ($1,$2,$3,now())
         ON CONFLICT (user_id, lab_id) DO UPDATE SET done = EXCLUDED.done, updated_at = now()`,
        [user.id, lab.id, done === false ? 0 : 1]);
      if (done !== false) { await awardXp(user.id, `lab:${lab.id}`, LAB_XP); await markActivity(user.id); }
      return json({ ok: true, labId: lab.id, ...(await stateFor(user)) });
    }
    if (path === "/api/tutor" && req.method === "POST") {
      const { question } = await body();
      const q = String(question || "").trim().slice(0, 500);
      if (!q) return err("Please type a question.");
      const usedRow = await db.query(
        "SELECT count FROM tutor_usage WHERE user_id = $1 AND day = $2", [user.id, today()]);
      let usedToday = usedRow.rows[0]?.count || 0;
      if (usedToday >= 30) return err("Daily tutor limit finished (30/day). Come back tomorrow.", 429);
      let answer = "", mode = "offline";
      const key = process.env.GEMINI_API_KEY;
      if (key) {
        const models = [...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash-lite",
          "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"].filter(Boolean))];
        for (const model of models) {
          try {
            const ctrl = new AbortController(); const timer = setTimeout(()=>ctrl.abort(), 12000);
            const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
              { method:"POST", signal:ctrl.signal, headers:{"content-type":"application/json"},
                body: JSON.stringify({ contents:[{parts:[{text:`You are a tutor for RV University B.Tech CSE Semester II (Linear Algebra, Data Structures, DBMS, Operating Systems, Digital Circuits, Entrepreneurial Mindset). Answer in very simple English, short sentences, one real-life example, max 150 words. Question: ${q}`}]}] }) });
            clearTimeout(timer);
            if (r.ok) { const d:any = await r.json(); answer = d?.candidates?.[0]?.content?.parts?.map((x:any)=>x.text).join("") || ""; if (answer) { mode="gemini"; break; } }
            else console.error(`tutor gemini model ${model} HTTP ${r.status}`);
          } catch (e:any) { console.error(`tutor gemini model ${model} failed: ${e?.name || "error"}`); }
        }
      }
      if (!answer) { answer = tutorOffline(q); mode = "offline"; }
      // Only real Gemini answers consume the 30/day quota; offline KB
      // answers are free and must not burn a student's daily limit.
      if (mode === "gemini") {
        const inc = await db.query(
          `INSERT INTO tutor_usage (user_id, day, count) VALUES ($1,$2,1)
           ON CONFLICT (user_id, day) DO UPDATE SET count = tutor_usage.count + 1 RETURNING count`,
          [user.id, today()]);
        usedToday = inc.rows[0].count;
      }
      await markActivity(user.id);
      return json({ ok:true, answer, mode, usedToday, limit: 30 });
    }
    if (path === "/api/mock/start" && req.method === "POST") {
      const { subjectId, exclude } = await body();
      const subject = subjectId ? SUBJECTS.find((x:any)=>x.id===subjectId) : null;
      if (subjectId && !subject) return err("Subject not found.",404);
      let pool = SUBJECTS.filter((x:any)=>!subjectId || x.id===subjectId)
        .flatMap((x:any)=>x.quiz.map((q:any,qIndex:number)=>({subjectId:x.id,subjectName:x.name,qIndex,q:q.q,options:q.options})));
      const ex = new Set(Array.isArray(exclude)?exclude:[]);
      let fresh = pool.filter((x:any)=>!ex.has(x.subjectId+":"+x.qIndex));
      // Subject pool is 8 questions; all-subjects pool is 80. Never promise
      // 20 for a single subject: issue min(20, pool) and say the real count.
      const want = Math.min(20, pool.length);
      if (fresh.length < want) fresh = pool;
      const questions = shuffle([...fresh]).slice(0, want);
      const attemptId = await issueAttempt(user.id,"mock",String(subjectId||"all"),
        questions.map((x:any)=>x.subjectId+":"+x.qIndex));
      return json({ ok:true, attemptId, questions, total:questions.length, passPercent:80,
        note:"Practice mock in CIE+SEE style. Not real previous papers." });
    }
    if (path === "/api/mock/submit" && req.method === "POST") {
      const { attemptId, items } = await body();
      const attempt = await claimAttempt(user.id,"mock",attemptId);
      if (!attempt) return err("Mock test expired. Please start the mock again.",400);
      const list = Array.isArray(items)?items:[];
      let score=0;
      const results=attempt.keys.map((key:string,i:number)=>{
        const [subjectId,qIndex]=key.split(":");
        const sub=SUBJECTS.find((x:any)=>x.id===subjectId); const q=sub?.quiz?.[Number(qIndex)];
        const correct=!!q && Number(list[i]?.choice ?? list[i])===q.answer; if(correct)score++;
        return {correct, answer:q?.answer, explain:q?.explain, subjectName:sub?.name, q:q?.q, options:q?.options};
      });
      const total=attempt.keys.length, pct=total?Math.round(score/total*100):0, passed=pct>=80;
      const key=String(attempt.subject_key||"all");
      await db.query(`INSERT INTO mock_results (user_id,subject_id,best_score,total,attempts,updated_at) VALUES ($1,$2,$3,$4,1,now())
        ON CONFLICT (user_id,subject_id) DO UPDATE SET best_score=GREATEST(mock_results.best_score,EXCLUDED.best_score),total=EXCLUDED.total,attempts=mock_results.attempts+1,updated_at=now()`,
        [user.id,key,score,total]);
      if (passed) await awardXp(user.id, `mock:${key}:${today()}`, 100);
      await markActivity(user.id);
      return json({ok:true,score,total,percent:pct,passed,results,...(await stateFor(user))});
    }

    if (path === "/api/pyq/start" && req.method === "POST") {
      const { subjectId, exclude } = await body();
      if (subjectId && !SUBJECTS.some((x:any)=>x.id===subjectId)) return err("Subject not found.",404);
      let pool = PYQ_PRACTICE.map((q:any,qIndex:number)=>({qIndex,subjectId:q.subjectId,subjectName:SUBJECTS.find((x:any)=>x.id===q.subjectId)?.name||q.subjectId,q:q.q,options:q.options}))
        .filter((x:any)=>!subjectId || x.subjectId===subjectId);
      const ex = new Set(Array.isArray(exclude)?exclude:[]);
      let fresh = pool.filter((x:any)=>!ex.has(String(x.qIndex)));
      const want = Math.min(20, pool.length);
      if (fresh.length < want) fresh = pool;
      const questions = shuffle([...fresh]).slice(0, want);
      const attemptId = await issueAttempt(user.id,"pyq",String(subjectId||"all"),
        questions.map((x:any)=>String(x.qIndex)));
      return json({ ok:true, attemptId, questions, total:questions.length, passPercent:80,
        note:"PYQ-style practice questions (topics from real RVU papers). These practice questions are NOT real previous papers." });
    }
    if (path === "/api/pyq/submit" && req.method === "POST") {
      const { attemptId, items } = await body();
      const attempt = await claimAttempt(user.id,"pyq",attemptId);
      if (!attempt) return err("PYQ practice expired. Please start again.",400);
      const list = Array.isArray(items)?items:[];
      let score=0;
      const results=attempt.keys.map((key:string,i:number)=>{
        const q=PYQ_PRACTICE[Number(key)];
        const correct=!!q && Number(list[i]?.choice ?? list[i])===q.answer; if(correct)score++;
        return {correct, answer:q?.answer, explain:q?.explain, subjectName:SUBJECTS.find((x:any)=>x.id===q?.subjectId)?.name, q:q?.q, options:q?.options};
      });
      const total=attempt.keys.length, pct=total?Math.round(score/total*100):0, passed=pct>=80;
      const key="pyq:"+String(attempt.subject_key||"all");
      await db.query(`INSERT INTO mock_results (user_id,subject_id,best_score,total,attempts,updated_at) VALUES ($1,$2,$3,$4,1,now())
        ON CONFLICT (user_id,subject_id) DO UPDATE SET best_score=GREATEST(mock_results.best_score,EXCLUDED.best_score),total=EXCLUDED.total,attempts=mock_results.attempts+1,updated_at=now()`,
        [user.id,key,score,total]);
      if (passed) await awardXp(user.id, `pyq:${key}:${today()}`, 100);
      await markActivity(user.id);
      return json({ok:true,score,total,percent:pct,passed,results,...(await stateFor(user))});
    }
    if (path === "/api/code/check" && req.method === "POST") {
      const { challengeId, code } = await body();
      if (String(code || "").length > 20000) return err("Code is too long. Please shorten it.", 400);
      const ch = CODING.find((c:any)=>c.id===challengeId);
      if (!ch) return err("Challenge not found.",404);
      // Steps AND output/values are checked (see code-check.ts). Student
      // code is never executed; stack/queue output is safely simulated, so
      // wrong values fail and comments cannot pass a check.
      const { checks, passed, output } = checkCodingChallenge(ch, String(code || ""));
      if (passed) { await awardXp(user.id,`code:${ch.id}`,40); await markActivity(user.id); }
      return json({ok:true,passed,checks,expected:ch.expected,output,hint:passed?"Great! +40 XP (once per challenge).":"Not yet. Steps and output are both checked — wrong values will not pass, and comments do not count. Fix the ❌ lines and check again. Hint: "+ch.hint,...(await stateFor(user))});
    }

    // ---- Hackathons (Weekly + Pro) ----
    // One scored attempt per user per mode per ISO week (Asia/Kolkata).
    // After the scored attempt is submitted, new starts are practice only:
    // no score/XP/leaderboard change. Late submit (after deadline + 60s
    // grace) is scored as time-up with the answers received; Weekly speed
    // bonus is 0 for time-up. Answers/expected values are never sent to the
    // client before final submit.
    const hackAttemptView = (row: any) => ({
      attemptId: row.id, mode: row.mode, weekKey: row.week_key,
      scored: !!row.scored, practice: !row.scored,
      durationSec: row.duration_sec,
      startedAt: new Date(row.started_at).toISOString(),
      deadlineAt: new Date(row.deadline_at).toISOString(),
      serverNow: new Date().toISOString(),
    });
    const hackStartPayload = (row: any, resumed = false) => ({
      ok: true, ...hackAttemptView(row), resumed,
      ...(row.mode === "weekly"
        ? { questions: weeklyQuestions(SUBJECTS, row.week_key)
            .map(({ answer, explain, ...q }) => q) }
        : { challenges: publicProChallenges(), hintCost: HINT_COST, checkLimit: PRO_CHECK_LIMIT }),
    });
    const getHackAttempt = async (attemptId: any) => {
      const id = Number(attemptId);
      if (!Number.isInteger(id) || id <= 0) return null;
      const { rows } = await db.query(
        "SELECT * FROM hackathon_attempts WHERE id = $1 AND user_id = $2", [id, user.id]);
      return rows[0] || null;
    };
    const hackTimeUp = (row: any) =>
      Date.now() > new Date(row.deadline_at).getTime() + DEADLINE_GRACE_SEC * 1000;
    const parseJson = (text: any, fallback: any) => {
      try { return JSON.parse(text || ""); } catch { return fallback; }
    };

    if (path === "/api/hackathon/status" && req.method === "GET") {
      const weekKey = istWeekKey();
      const modeStatus = async (mode: string) => {
        const { rows } = await db.query(
          `SELECT * FROM hackathon_attempts
           WHERE user_id = $1 AND mode = $2 AND week_key = $3 AND scored = 1`, [user.id, mode, weekKey]);
        const row = rows[0];
        const best = await db.query(
          `SELECT COALESCE(MAX(score),0)::int AS best FROM hackathon_attempts
           WHERE user_id = $1 AND mode = $2 AND scored = 1 AND submitted_at IS NOT NULL`, [user.id, mode]);
        return {
          bestScore: best.rows[0].best,
          scoredDone: !!(row && row.submitted_at),
          score: row?.submitted_at ? row.score : null,
          correct: row?.submitted_at ? row.correct_count : null,
          inProgress: row && !row.submitted_at ? hackAttemptView(row) : null,
        };
      };
      return json({ ok: true, weekKey, resetRule: "New hackathon every Monday 00:00 IST.",
        weekly: await modeStatus("weekly"), pro: await modeStatus("pro"),
        hintCost: HINT_COST, checkLimit: PRO_CHECK_LIMIT });
    }

    if (path === "/api/hackathon/start" && req.method === "POST") {
      const { mode, durationMin } = await body();
      if (mode !== "weekly" && mode !== "pro") return err("Choose Weekly or Pro hackathon.");
      let durationSec = WEEKLY_DURATION_SEC;
      if (mode === "pro") {
        if (!PRO_DURATIONS_MIN.includes(Number(durationMin)))
          return err("Choose Pro duration: 45 minutes, 2 hours, or 4 hours.");
        durationSec = Number(durationMin) * 60;
      }
      const weekKey = istWeekKey();
      const insertAttempt = async (scored: number) => {
        const now = new Date();
        const { rows } = await db.query(
          `INSERT INTO hackathon_attempts (user_id, mode, week_key, scored, duration_sec, started_at, deadline_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [user.id, mode, weekKey, scored, durationSec,
           now.toISOString(), new Date(now.getTime() + durationSec * 1000).toISOString()]);
        return rows[0];
      };
      const scoredRow = async () => (await db.query(
        `SELECT * FROM hackathon_attempts
         WHERE user_id = $1 AND mode = $2 AND week_key = $3 AND scored = 1`,
        [user.id, mode, weekKey])).rows[0];
      let existing = await scoredRow();
      if (existing && !existing.submitted_at)
        return json(hackStartPayload(existing, true)); // resume, timer keeps running
      if (existing && existing.submitted_at)
        return json(hackStartPayload(await insertAttempt(0))); // practice try
      try {
        return json(hackStartPayload(await insertAttempt(1)));
      } catch (e: any) {
        // Unique index race: another start created the scored attempt first.
        existing = await scoredRow();
        if (existing && !existing.submitted_at) return json(hackStartPayload(existing, true));
        if (existing) return json(hackStartPayload(await insertAttempt(0)));
        throw e;
      }
    }

    if (path === "/api/hackathon/pro/check" && req.method === "POST") {
      const { attemptId, challengeId, answer } = await body();
      const row = await getHackAttempt(attemptId);
      if (!row || row.mode !== "pro") return err("Pro hackathon attempt not found.", 404);
      const ch = PRO_CHALLENGES.find((c) => c.id === challengeId);
      if (!ch) return err("Challenge not found.", 404);
      if (row.submitted_at) return err("This attempt is already submitted.", 409);
      if (hackTimeUp(row)) return err("Time up. Please submit your hackathon now.", 400);
      if (typeof answer === "string" && answer.length > 5000)
        return err("Answer is too long. Please shorten your code.", 400);
      const checksUsed = parseJson(row.checks, {});
      const used = Number(checksUsed[ch.id] || 0);
      if (used >= PRO_CHECK_LIMIT)
        return json({ ok: false, checksLeft: 0,
          error: `Check limit finished for this challenge (${PRO_CHECK_LIMIT} checks). Final submit still works.` }, 429);
      checksUsed[ch.id] = used + 1;
      await db.query("UPDATE hackathon_attempts SET checks = $1 WHERE id = $2",
        [JSON.stringify(checksUsed), row.id]);
      const result = checkProChallenge(ch, answer);
      return json({ ok: true, challengeId: ch.id, ...result,
        checksUsed: used + 1, checksLeft: PRO_CHECK_LIMIT - used - 1,
        note: "Steps and values are checked. Code is not run on a real server. Expected answer is shown after final submit." });
    }

    if (path === "/api/hackathon/pro/hint" && req.method === "POST") {
      const { attemptId, challengeId } = await body();
      const row = await getHackAttempt(attemptId);
      if (!row || row.mode !== "pro") return err("Pro hackathon attempt not found.", 404);
      const ch = PRO_CHALLENGES.find((c) => c.id === challengeId);
      if (!ch) return err("Challenge not found.", 404);
      if (row.submitted_at) return err("This attempt is already submitted.", 409);
      if (hackTimeUp(row)) return err("Time up. Please submit your hackathon now.", 400);
      const hints: string[] = parseJson(row.hints, []);
      const alreadyUsed = hints.includes(ch.id);
      if (!alreadyUsed) {
        hints.push(ch.id);
        await db.query("UPDATE hackathon_attempts SET hints = $1 WHERE id = $2",
          [JSON.stringify(hints), row.id]);
      }
      return json({ ok: true, challengeId: ch.id, hint: ch.hint,
        hintCost: HINT_COST, hintsUsed: hints, alreadyUsed });
    }

    if (path === "/api/hackathon/submit" && req.method === "POST") {
      const { attemptId, answers } = await body();
      const row = await getHackAttempt(attemptId);
      if (!row) return err("Hackathon attempt not found.", 404);
      const cleanAnswers = (raw: any) => {
        const list = Array.isArray(raw) ? raw : [];
        if (row.mode === "weekly")
          return list.slice(0, 20).map((a: any) =>
            Number.isInteger(Number(a)) && Number(a) >= 0 && Number(a) <= 3 && a !== null ? Number(a) : null);
        return PRO_CHALLENGES.map((_, i) => {
          const a = list[i];
          if (typeof a === "string") return a.slice(0, 5000);
          if (Number.isInteger(Number(a)) && a !== null && a !== undefined) return Number(a);
          return "";
        });
      };
      const computeResult = (list: any[], elapsedSec: number, timeUp: boolean) => {
        if (row.mode === "weekly") {
          const questions = weeklyQuestions(SUBJECTS, row.week_key);
          let correct = 0;
          const results = questions.map((q, i) => {
            const ok = list[i] === q.answer;
            if (ok) correct++;
            return { correct: ok, choice: list[i] ?? null, answer: q.answer,
              explain: q.explain, subjectName: q.subjectName, source: q.source,
              q: q.q, options: q.options };
          });
          const scored = scoreWeekly(correct, elapsedSec, timeUp);
          return { correct, total: questions.length, score: scored.score,
            breakdown: { answerPoints: scored.answerPoints, speedBonus: scored.speedBonus },
            results };
        }
        const hints: string[] = parseJson(row.hints, []);
        let correct = 0, challengePoints = 0, hintCostTotal = 0, score = 0;
        const results = PRO_CHALLENGES.map((ch, i) => {
          const ok = proAnswerCorrect(ch, list[i]);
          const hintUsed = hints.includes(ch.id);
          const earned = ok ? Math.max(0, ch.points - (hintUsed ? HINT_COST : 0)) : 0;
          if (ok) { correct++; challengePoints += ch.points; }
          if (ok && hintUsed) hintCostTotal += HINT_COST;
          score += earned;
          return { challengeId: ch.id, title: ch.title, subjectName: ch.subjectName,
            points: ch.points, earned, correct: ok, hintUsed,
            yourAnswer: ch.kind === "mcq"
              ? (ch.options?.[Number(list[i])] ?? "No option selected")
              : String(list[i] ?? "").slice(0, 500),
            expected: ch.expected, explain: ch.explain };
        });
        return { correct, total: PRO_CHALLENGES.length, score,
          breakdown: { challengePoints, hintCostTotal }, results };
      };
      if (row.submitted_at) {
        // Idempotent: same stored result, no second XP award.
        const stored = computeResult(cleanAnswers(parseJson(row.answers, [])),
          row.elapsed_sec || 0, !!row.time_up);
        return json({ ok: true, alreadySubmitted: true, ...hackAttemptView(row),
          score: row.score, maxScore: 1000, correct: row.correct_count,
          total: stored.total, elapsedSec: row.elapsed_sec, timeUp: !!row.time_up,
          xpAwarded: 0, breakdown: stored.breakdown, results: stored.results,
          ...(await stateFor(user)) });
      }
      const list = cleanAnswers(answers);
      const timeUp = hackTimeUp(row);
      const elapsedSec = timeUp ? row.duration_sec
        : Math.min(row.duration_sec,
            Math.max(0, Math.round((Date.now() - new Date(row.started_at).getTime()) / 1000)));
      const result = computeResult(list, elapsedSec, timeUp);
      const updated = await db.query(
        `UPDATE hackathon_attempts
         SET submitted_at = now(), score = $1, correct_count = $2,
             elapsed_sec = $3, time_up = $4, answers = $5
         WHERE id = $6 AND submitted_at IS NULL RETURNING id`,
        [result.score, result.correct, elapsedSec, timeUp ? 1 : 0,
         JSON.stringify(list), row.id]);
      if (!updated.rows.length) {
        const fresh = await getHackAttempt(row.id);
        const stored = computeResult(cleanAnswers(parseJson(fresh.answers, [])),
          fresh.elapsed_sec || 0, !!fresh.time_up);
        return json({ ok: true, alreadySubmitted: true, ...hackAttemptView(fresh),
          score: fresh.score, maxScore: 1000, correct: fresh.correct_count,
          total: stored.total, elapsedSec: fresh.elapsed_sec, timeUp: !!fresh.time_up,
          xpAwarded: 0, breakdown: stored.breakdown, results: stored.results,
          ...(await stateFor(user)) });
      }
      let xpAwarded = 0;
      if (row.scored) {
        xpAwarded = xpForHackathonScore(result.score);
        await awardXp(user.id, `hackathon:${row.mode}:${row.week_key}`, xpAwarded);
      }
      await markActivity(user.id);
      return json({ ok: true, ...hackAttemptView(row),
        score: result.score, maxScore: 1000, correct: result.correct,
        total: result.total, elapsedSec, timeUp, xpAwarded,
        breakdown: result.breakdown, results: result.results,
        ...(await stateFor(user)) });
    }

    if (path === "/api/hackathon/leaderboard" && req.method === "GET") {
      const mode = url.searchParams.get("mode") || "weekly";
      if (mode !== "weekly" && mode !== "pro") return err("Choose Weekly or Pro leaderboard.");
      const weekKey = istWeekKey();
      const rankRows = (rows: any[]) => {
        const sorted = [...rows].sort((a, b) =>
          b.score - a.score || a.elapsed_sec - b.elapsed_sec ||
          new Date(a.submitted_at || 0).getTime() - new Date(b.submitted_at || 0).getTime());
        const ownIndex = sorted.findIndex((r) => r.user_id === user.id);
        return {
          // Name + Master ID badge only: email is used server-side to set
          // isMaster and is never included in the leaderboard payload.
          top: sorted.slice(0, 20).map((r, i) => ({
            rank: i + 1, name: r.name, score: r.score,
            elapsedSec: r.elapsed_sec, weekKey: r.week_key, isYou: r.user_id === user.id,
            isMaster: isMasterUser(r), role: roleOf(r) })),
          own: ownIndex >= 0 ? { rank: ownIndex + 1, score: sorted[ownIndex].score,
            elapsedSec: sorted[ownIndex].elapsed_sec, totalPlayers: sorted.length,
            isMaster: isMasterUser(sorted[ownIndex]), role: roleOf(sorted[ownIndex]) } : null,
        };
      };
      const week = await db.query(
        `SELECT a.user_id, u.name, u.email, a.score, a.elapsed_sec, a.week_key, a.submitted_at
         FROM hackathon_attempts a JOIN users u ON u.id = a.user_id
         WHERE a.mode = $1 AND a.week_key = $2 AND a.scored = 1 AND a.submitted_at IS NOT NULL`,
        [mode, weekKey]);
      const allTime = await db.query(
        `SELECT DISTINCT ON (a.user_id) a.user_id, u.name, u.email, a.score, a.elapsed_sec, a.week_key, a.submitted_at
         FROM hackathon_attempts a JOIN users u ON u.id = a.user_id
         WHERE a.mode = $1 AND a.scored = 1 AND a.submitted_at IS NOT NULL
         ORDER BY a.user_id, a.score DESC, a.elapsed_sec ASC, a.submitted_at ASC`,
        [mode]);
      return json({ ok: true, mode, weekKey,
        week: rankRows(week.rows),
        allTime: { label: "All-time best score (best single week per student)",
          ...rankRows(allTime.rows) } });
    }
    return err("Not found.", 404);
  };
}
