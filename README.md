# BTech Hons RVU

**RV University B.Tech. (Hons.) CSE — Semester II Study Website**

Study website for **RV University B.Tech. (Hons.) CSE — Semester II (2026 Scheme)**.
Simple-English lessons for all 10 Semester II subjects: 6 main (Linear Algebra, Data Structures, DBMS,
Operating Systems, Digital Circuits, Entrepreneurial Mindset) plus alternate/shared
(Engineering Explorations CS1841, Exploring Science CS1806, Constitution of India and
Professional Ethics, Yoga & Wellbeing CS1925), each with 5 module lessons,
worked examples, hands-on practice, hint/answer questions, lab lists, hard subject quizzes (application/calculation) + hard PYQ-style practice,
flashcards, AI Tutor (simple English, offline knowledge base, optional Gemini via GEMINI_API_KEY env), video references (2 free YouTube per main subject, same-screen embed), CIE+SEE style practice mock test (80% pass, not real previous papers), Data Structures + SQL coding practice terminal (steps and output/values checked server-side without executing student code; wrong values fail, comments do not count), 40 required labs (DS/DBMS/OS/Digital) with steps and output/values checked server-side without executing student code (own meaningful code lines required; comments/renaming do not count; offline lab completion also available), Linear Algebra short notes + 45 practice questions (Easy/Medium/Hard, solutions given) + formula sheet + separate notes PDF per subject (/api/notes/<subjectId>.pdf, e.g. /api/notes/data-structures.pdf; no combined all-subjects PDF; **notes PDFs and full course content are login-only** — logged-out visitors see only subject names/codes via /api/public-meta; printable KWL chart page in each PDF and a fillable saved KWL chart on each subject page), a 14-week study plan, daily challenge, XP, levels, badges, streak, and saved
per-user progress. All modules are open — no sequential locking.

**Hackathons** (menu: 🏆 Hackathons, `/hackathon`): Weekly Hackathon — 20 hard
questions (2 per subject, from the hard quiz + PYQ-style pools, same seeded set for
all students that week), 30 minutes, score /1000 (40/correct + speed bonus up to
200 when at least half are correct); Pro Hackathon — 12 practical challenges
(DS code, DBMS SQL, OS calculations, Digital Circuits, Linear Algebra,
debug/scenario; points sum to 1000), duration choice 45 min / 2 hrs / 4 hrs,
per-challenge Check (5 checks each, steps+values checked, code never executed),
hints cost 10 points. Pro code/SQL editors start blank — students write the
full program/query from scratch with their own variable names (Python/C/Java
styles accepted; empty, comment-only and wrong values fail). One scored attempt per user per mode per ISO week
(Asia/Kolkata, resets Monday 00:00 IST); practice retries after that do not
change score/XP/leaderboard. Late submit after deadline + 60s grace is scored
as time-up with answers received (Weekly speed bonus 0). XP once per week by
score tier (800+ = 200, 600+ = 150, 400+ = 100, finish = 50). Weekly and
all-time-best leaderboards (top 20 + own rank) per mode. Answers/expected
values are server-only until final submit. The owner account (`ADMIN_EMAILS`, default the site owner's email) is the
**👑 Master ID**: badged as Master ID in the menu/header, home, profile,
admin users table and hackathon leaderboards (name + badge only, no email on
leaderboards), shown separately on the admin page and not counted in Total
Users (students only; CSV export has a Role column: Master ID / Student).
Master/admin status is decided server-side from `ADMIN_EMAILS`; normal
students get 403 on admin endpoints. Admin only (`ADMIN_EMAILS`) can
reset a student's current-week scored attempt (Admin page → Reset Hackathon
Attempt, or admin's own reset buttons on the Hackathons page): deletes the
attempt and leaderboard entry, reverses its XP award, and allows one fresh
scored try; students cannot reset themselves. Hackathon badges are derived
from submitted scored attempts, so a badge earned only by a reset attempt
disappears.

Marks rule shown in the app: **CIE 70 (min 28) + SEE 30 (min 12), pass 40.**

## Stack

- **Server:** Bun (TypeScript, no compile step) — `server/src/`
- **Client:** vanilla JS/CSS SPA — `client/` (always-visible hamburger menu)
- **Content:** JSON in `content-parts/` + `shared/extra.json` (study plan, alternate courses)
- **Database:** Postgres via `DATABASE_URL` (Neon in production). Tests use in-memory
  PGlite (`@electric-sql/pglite`, dev dependency only).
- **Auth:** multi-user register/login, salted PBKDF2 password hashes (600k iterations),
  hashed session tokens (HttpOnly cookie), login lockout (5 fails → 15 min),
  one-time recovery-code password reset (no email needed). Generic placeholders only.

## Local run

```bash
bun install
# Any Postgres works locally, e.g. a free Neon dev branch:
DATABASE_URL="postgres://..." bun run dev
# open http://localhost:3000
```

Without `DATABASE_URL` the server refuses to start — on purpose. Render's free
filesystem is wiped on restart/sleep, so production data must live in Neon, never in
local files.

## Tests

```bash
bun install
bun run test    # in-memory Postgres; register/login/lockout/isolation/recovery/quiz/health
bun run build   # bundle check
```

## Deploy on Render + Neon (free)

This is a **second** free service next to SOCShield Academy. Free instance-hours
(**750/month**) are shared across the whole Render workspace, and free services sleep
after **15 minutes** idle and take **about 1 minute** to wake. **Do not add a
keep-alive ping to both sites** — two always-awake services exhaust the 750 hours in
about 15 days and Render then suspends both until the next month. Normal study use
(a few hours a day) is fine.

### Step 1 — New Neon project

1. Go to [neon.tech](https://neon.tech) → sign in → **New Project**.
2. Name: `btechcs-rvu`, region: **AWS Asia Pacific 1 (Singapore)**.
3. Open **Connect**, keep **connection pooling ON**, copy the connection string.
   Keep it private — paste it only into Render in Step 2, never in chat or this repo.

### Step 2 — Render Blueprint

1. Go to [render.com](https://render.com) → **New +** → **Blueprint**.
2. Connect/select the GitHub repo **`amithcr7/btechcs-rvu`**.
   (If the repo is private, Render's GitHub app must be allowed to access it —
   check Render → Account Settings → GitHub, and the repo selection there.)
3. Render reads `render.yaml`: free Docker web service `btechcs-rvu`,
   Singapore, health check `/healthz`.
4. When asked for **`DATABASE_URL`**, paste the Neon connection string from Step 1.
   `NODE_ENV=production` is already set by the blueprint.
5. Click **Apply / Deploy** and wait for the build to finish.

### Step 3 — Verify (do not skip)

1. Open `https://btechcs-rvu.onrender.com/healthz` — expect `{"ok":true}`
   (first open after sleep can take about a minute).
2. Open the site, **register a test account**, save the recovery code shown once.
3. Finish Linear Algebra Module 1, reload the page — progress and XP must still be there.
4. Logout, login again — same progress. Try **Forgot password** with the recovery code.

Only after these checks pass is the site live. The URL above is the expected name;
if Render assigns a different one, use the URL shown in the Render dashboard.

## Environment variables

| Name | Where | Value |
|---|---|---|
| `DATABASE_URL` | Render Environment (secret) | Neon pooled connection string |
| `NODE_ENV` | `render.yaml` | `production` |
| `PORT` | Set by Render | — |

No other keys are needed for v1 (no email/AI services).

## Bug-hunt fixes 2026-12-28

- PYQ real-paper buttons open the MNEMOS-ZERO archive search for that exact
  paper (`/search?q=PAP-...`, verified 200) because the archive's direct
  `/paper/...` routes returned HTTP 404 while the papers still exist in its API.
- Daily/Mock/PYQ questions are server-issued attempts; submit scores only the
  issued set (no 1-question/duplicate XP farming; daily 0-correct earns no XP).
  Mock subject mode = 8 questions, PYQ subject mode = 6, all-subjects = 20.
- Recovery-code regeneration requires password confirmation. Registration is
  rate-limited per IP/email; login throttled per IP. Daily/streak/tutor days
  use Asia/Kolkata. Offline tutor answers do not consume the 30/day Gemini quota.
- Security headers (CSP allowing youtube-nocookie embeds), asset 404s,
  submission/name size caps, dead textbook links replaced with WorldCat
  library search, PYQ answer positions balanced 15/15/15/15.
- TODO (owner): set `ADMIN_EMAILS` in Render Environment, then remove the
  built-in owner-email default from `server/src/app.ts` and `render.yaml`
  (kept for now so admin/Master ID access cannot be locked out unverified).


## 2026-12-31 design update (same as Cyber Sec Academy)

Clean URLs everywhere (`/subject/<id>`, `/labs`, `/hackathon` — old `#/...` links auto-convert), difficulty network signal bars (3 rounded bars: Beginner 1, Intermediate 2, Advanced 3) on subjects/modules/labs/quizzes/hackathons, glass-bubble Learning Map on the home page (each subject a different glow colour, hover/tap grows the bubble), simplified grouped hamburger menu (Dashboard, Learn, Practice, Compete, Account), certificate badge visuals on Badges/Hackathons, and footer clearance so the AI Tutor button never covers content. Modules stay unlocked, Master ID unchanged.
