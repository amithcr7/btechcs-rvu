process.env.PBKDF2_ITERATIONS = "1000"; // fast hashing in tests only
import { connectTestDb, migrate } from "../server/src/db";
import { totpCode } from "../server/src/auth-security";
import { createApp, SUBJECTS, LABS } from "../server/src/app";
import { LAB_CORRECT, LAB_WRONG } from "./lab-fixtures";
import { askGeminiText } from "../server/src/tutor-gemini";
import { istWeekKey, weeklyQuestions, scoreWeekly, xpForHackathonScore,
  PRO_CHALLENGES, publicProChallenges, checkProChallenge, proAnswerCorrect } from "../server/src/hackathon";

let passed = 0, failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`ok - ${name}`); }
  else { failed++; console.log(`FAIL - ${name} ${extra}`); }
}

const db = await connectTestDb();
const handle = createApp(db);
const req = (path: string, opts: any = {}, cookie = "") =>
  handle(new Request(`http://test${path}`, {
    method: opts.method || (opts.body ? "POST" : "GET"),
    headers: { "content-type": "application/json", ...(opts.headers || {}), ...(cookie ? { cookie } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }));
const cookieOf = (res: Response) => (res.headers.get("set-cookie") || "").split(";")[0];

// Content coverage
check("10 subjects (6 main + 4 alternate/shared)", SUBJECTS.length === 10, `got ${SUBJECTS.length}`);
check("50 modules (10 subjects x 5)", SUBJECTS.every((s: any) => s.modules.length === 5));
check("every module has summary/example/concepts/worked/practice/questions",
  SUBJECTS.every((s: any) => s.modules.every((m: any) =>
    m.summary && m.example && m.concepts.length >= 4 && m.worked.steps.length >= 3 &&
    m.practice.length >= 3 && m.questions.length >= 3)));
check("every subject has 8 quiz + 8 flashcards",
  SUBJECTS.every((s: any) => s.quiz.length === 8 && s.flashcards.length === 8));
check("quiz answers valid", SUBJECTS.every((s: any) => s.quiz.every((q: any) =>
  q.options.length === 4 && q.answer >= 0 && q.answer <= 3)));
// Hard quiz quality: unique options/questions, explanations, balanced answer positions
check("hard quiz: 4 unique options + explanation each", SUBJECTS.every((s: any) => s.quiz.every((q: any) =>
  new Set(q.options).size === 4 && q.explain && q.explain.length >= 30)));
check("hard quiz: no duplicate question text within subject", SUBJECTS.every((s: any) =>
  new Set(s.quiz.map((q: any) => q.q)).size === s.quiz.length));
const ansDist = (qs: any[]) => [0,1,2,3].map(i => qs.filter((q: any) => q.answer === i).length);
check("hard quiz: answer positions balanced per subject (max 3 of 8 same letter)",
  SUBJECTS.every((s: any) => Math.max(...ansDist(s.quiz)) <= 3),
  JSON.stringify(SUBJECTS.map((s: any) => ansDist(s.quiz))));
check("hard quiz: overall each letter used 15-25 times",
  ansDist(SUBJECTS.flatMap((s: any) => s.quiz)).every((n: number) => n >= 15 && n <= 25),
  JSON.stringify(ansDist(SUBJECTS.flatMap((s: any) => s.quiz))));

// Health + content API (answers stripped)
let res = await req("/healthz");
check("health ok", res.status === 200 && (await res.json()).ok === true);
res = await req("/api/content");
check("content API login-only: unauthenticated GET 401", res.status === 401, `got ${res.status}`);
res = await req("/api/content", { method: "HEAD" });
check("content API login-only: unauthenticated HEAD 401", res.status === 401, `got ${res.status}`);
res = await req("/api/notes/data-structures.pdf");
check("notes PDF login-only: unauthenticated GET 401, no PDF", res.status === 401 && !(await res.text()).startsWith("%PDF"));
res = await req("/api/notes/data-structures.pdf", { method: "HEAD" });
check("notes PDF login-only: unauthenticated HEAD 401", res.status === 401, `got ${res.status}`);
res = await req("/api/public-meta");
const meta = await res.json();
check("public meta: 10 subjects for landing, no lessons/quiz/answers",
  meta.subjects.length === 10 && meta.subjects.every((x:any)=>x.modules.every((m:any)=>m.summary===undefined && m.concepts===undefined) && x.quiz===undefined) &&
  meta.labs.length === 0 && meta.videos.length === 0);
check("security headers on API", (res.headers.get("content-security-policy")||"").includes("youtube-nocookie") &&
  res.headers.get("x-content-type-options") === "nosniff" && res.headers.get("x-frame-options") === "DENY");

// Register user A
res = await req("/api/auth/register", { body: { name: "Test One", email: "one@example.com", password: "password123", paceHours: 2 } });
const regA = await res.json();
const cookieA = cookieOf(res);
check("register A", res.status === 201 && !!cookieA, JSON.stringify(regA));
check("recovery code issued", /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(regA.recoveryCode || ""));
res = await req("/api/auth/register", { body: { name: "Dup", email: "one@example.com", password: "password123" } });
check("duplicate email rejected", res.status === 409);

// Wrong password + login
res = await req("/api/auth/login", { body: { email: "one@example.com", password: "wrong-password" } });
check("wrong password rejected", res.status === 401);
res = await req("/api/auth/login", { body: { email: "one@example.com", password: "password123" } });
check("login A", res.status === 200 && !!cookieOf(res));

// Lockout after 5 fails (separate email)
for (let i = 0; i < 5; i++)
  await req("/api/auth/login", { body: { email: "lock@example.com", password: "nope-nope" } });
res = await req("/api/auth/login", { body: { email: "lock@example.com", password: "nope-nope" } });
check("login lockout after 5 fails", res.status === 429, `got ${res.status}`);

// Progress: all modules open, no sequential lock
const ds = SUBJECTS.find((s: any) => s.id === "data-structures");
res = await req("/api/progress", { body: { lessonId: ds.modules[4].id, done: true } }, cookieA);
check("module 5 open without previous modules", res.status === 200, `got ${res.status}`);
res = await req("/api/progress", { body: { lessonId: ds.modules[0].id, done: true } }, cookieA);
let state = await res.json();
check("complete module 1 + XP", state.progress[ds.modules[0].id] === true && state.xp >= 50, JSON.stringify(state.xp));
res = await req("/api/progress", { body: { lessonId: ds.modules[1].id, done: true } }, cookieA);
check("module 2 open", res.status === 200);

// Quiz scoring (all correct)
const answers = ds.quiz.map((q: any) => q.answer);
res = await req("/api/quiz", { body: { subjectId: "data-structures", answers } }, cookieA);
const quiz = await res.json();
check("quiz all-correct score", quiz.score === 8 && quiz.total === 8, JSON.stringify(quiz.score));

// Daily challenge: server-issued set, scored against issued questions only
res = await req("/api/daily/start", { body: {} }, cookieA);
const dailyStart = await res.json();
check("daily start issues 5 questions, no answers",
  dailyStart.questions.length === 5 && dailyStart.questions.every((q:any)=>q.answer===undefined) && !!dailyStart.attemptId);
res = await req("/api/daily", { body: { answers: [{ subjectId: "dbms", qIndex: 0, choice: 0 }] } }, cookieA);
check("daily submit without server attempt rejected (no XP farming)", res.status === 400, `got ${res.status}`);
const dailyAnswers = dailyStart.questions.map((q:any)=>({ choice: SUBJECTS.find((x:any)=>x.id===q.subjectId).quiz[q.qIndex].answer }));
res = await req("/api/daily", { body: { attemptId: dailyStart.attemptId, answers: dailyAnswers } }, cookieA);
const daily = await res.json();
check("daily challenge scored 5/5 from issued set", daily.correct === 5 && daily.total === 5 && !!daily.dailyDone);
res = await req("/api/daily", { body: { attemptId: dailyStart.attemptId, answers: dailyAnswers } }, cookieA);
check("daily attempt cannot be submitted twice", res.status === 400, `got ${res.status}`);

// Two-user isolation
res = await req("/api/auth/register", { body: { name: "Test Two", email: "two@example.com", password: "password456", paceHours: 1 } });
const cookieB = cookieOf(res);
res = await req("/api/me", {}, cookieB);
const stateB = await res.json();
check("user B progress isolated (empty)", Object.keys(stateB.progress).length === 0 && stateB.xp === 0);
check("user B pace saved", stateB.user.paceHours === 1);
res = await req("/api/me", {}, cookieA);
const stateA = await res.json();
check("user A progress kept", stateA.progress[ds.modules[0].id] === true && stateA.xp > 0);

// Settings
res = await req("/api/settings", { body: { paceHours: 3 } }, cookieB);
check("settings pace update", (await res.json()).user.paceHours === 3);

// Recovery-code reset
res = await req("/api/auth/reset", { body: { email: "one@example.com", recoveryCode: "AAAA-AAAA-AAAA", newPassword: "newpassword123" } });
check("wrong recovery code rejected", res.status === 401);
res = await req("/api/auth/reset", { body: { email: "one@example.com", recoveryCode: regA.recoveryCode, newPassword: "newpassword123" } });
const reset = await res.json();
check("recovery reset works + new code", res.status === 200 && !!reset.recoveryCode && reset.recoveryCode !== regA.recoveryCode);
res = await req("/api/me", {}, cookieA);
check("old session invalidated after reset", res.status === 401);
res = await req("/api/auth/login", { body: { email: "one@example.com", password: "newpassword123" } });
check("login with new password", res.status === 200);
res = await req("/api/auth/reset", { body: { email: "one@example.com", recoveryCode: regA.recoveryCode, newPassword: "another12345" } });
check("old recovery code single-use", res.status === 401);

// Logout
const cookieA2 = cookieOf(await req("/api/auth/login", { body: { email: "one@example.com", password: "newpassword123" } }));
await req("/api/auth/logout", { body: {} }, cookieA2);
res = await req("/api/me", {}, cookieA2);
check("logout invalidates session", res.status === 401);


// --- New features ---
res = await req("/api/content", {}, cookieB);
const c2 = await res.json();
check("content API subjects when logged in", c2.subjects.length === 10);
check("new subjects present with note+5 modules+quiz+flashcards", ["engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>{const s=c2.subjects.find((x:any)=>x.id===id);return s&&s.note&&s.modules.length===5&&s.quiz.length===8&&s.flashcards.length===8;}));
check("quiz answers not leaked", c2.subjects.every((s: any) => s.quiz.every((q: any) => q.answer === undefined)));
check("12 videos, 2 per main subject (new subjects: none unverified)", c2.videos.length===12 && SUBJECTS.slice(0,6).every((s:any)=>c2.videos.filter((v:any)=>v.subjectId===s.id).length===2));
check("video ids valid format", c2.videos.every((v:any)=>/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)));
const clientJs = await Bun.file(new URL("../client/app.js", import.meta.url)).text();
check("videos play in-page via nocookie embed, no YouTube navigation", clientJs.includes("youtube-nocookie.com/embed/") && clientJs.includes("video-facade") && !clientJs.includes("youtube.com/watch"));
check("formulas present", c2.formulas.length>=12);
check("coding 12 challenges, checks not leaked", c2.coding.length===12 && c2.coding.every((c:any)=>c.checks===undefined));
// Separate notes PDF per subject (no combined all-subjects PDF)
const pdfPlainText = (pdf: string) =>
  [...pdf.matchAll(/\((?:\\.|[^()\\])*\) Tj/g)]
    .map((m) => m[0].slice(1, -4).replace(/\\([()\\])/g, "$1")).join(" ").replace(/\s+/g, " ");
const cleanTitle = (t: string) => t.replace(/^Module \d+:\s*/i, "").replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
const LAB_SUBJECT_COUNTS: Record<string, number> = { "data-structures": 9, "dbms": 11, "operating-systems": 11, "digital-circuits": 9 };
// Expected pages incl. KWL page; LA 17 = short notes + 45 practice questions with solutions.
const NOTES_PAGES: Record<string, number> = { "linear-algebra": 17, "data-structures": 43, "dbms": 35,
  "operating-systems": 34, "digital-circuits": 31, "entrepreneurial-mindset": 15,
  "engineering-explorations": 14, "exploring-science": 15, "constitution-ethics": 14, "yoga-wellbeing": 14 };
const notesInfo: string[] = [];
for (const sub of SUBJECTS) {
  res = await req(`/api/notes/${sub.id}.pdf`, {}, cookieB);
  const pdf = await res.text();
  const text = pdfPlainText(pdf);
  const pages = (pdf.match(/\/Type \/Page[^s]/g) || []).length;
  notesInfo.push(`${sub.id}: ${pages} pages, ${Math.round(pdf.length / 1024)} KB`);
  const ownTitles = sub.modules.map((m: any) => cleanTitle(m.title));
  const otherTitles = SUBJECTS.filter((x: any) => x.id !== sub.id)
    .flatMap((x: any) => x.modules.map((m: any) => cleanTitle(m.title)));
  const labCount = LAB_SUBJECT_COUNTS[sub.id] || 0;
  check(`notes pdf ${sub.id}: PDF, filename, own subject+modules only`,
    res.status === 200 && pdf.startsWith("%PDF") &&
    (res.headers.get("content-type") || "").includes("application/pdf") &&
    res.headers.get("content-disposition") === `attachment; filename="btech-hons-rvu-${sub.id}-notes.pdf"` &&
    Number(res.headers.get("content-length")) === new TextEncoder().encode(pdf).byteLength &&
    (res.headers.get("cache-control") || "").includes("no-store") &&
    res.headers.get("accept-ranges") === "none" &&
    text.includes(sub.name) && text.includes(sub.code) &&
    ownTitles.every((t: string) => text.includes(t)) &&
    otherTitles.every((t: string) => !text.includes(t)) &&
    text.includes("Contents") && text.includes("How to Use These Notes") &&
    text.includes(`KWL Chart - ${sub.name}`) && text.includes("K - What I Know") &&
    text.includes("W - What I Want to Know") && text.includes("L - What I Learned") &&
    text.includes("Fill K and W before starting") && pages === NOTES_PAGES[sub.id] &&
    text.includes("Practice questions") &&
    (sub.id === "linear-algebra"
      ? text.includes("Short notes") && text.includes("Easy questions") && text.includes("Medium questions") &&
        text.includes("Hard questions") && text.includes("Solution:") && !text.includes("Exam tips")
      : text.includes("Exam tips")) &&
    pdf.includes("/MediaBox [0 0 595 842]") && text.includes("Page 2 of"),
    `pages=${pages} missing=${ownTitles.filter((t: string) => !text.includes(t))} leaked=${otherTitles.filter((t: string) => text.includes(t))}`);
  check(`notes pdf ${sub.id}: lab appendix ${labCount ? labCount + " labs" : "absent"}, formula sheet ${sub.id === "linear-algebra" ? "present" : "absent"}, references own subject`,
    (labCount ? (text.includes("Appendix: Lab Programs") && text.includes(`${labCount} labs`) &&
      LABS.filter((l: any) => l.subjectId === sub.id).every((l: any) => text.includes(cleanTitle(l.title).slice(0, 40))))
      : !text.includes("Appendix: Lab Programs")) &&
    (sub.id === "linear-algebra" ? text.includes("Linear Algebra Formula Sheet") : !text.includes("Linear Algebra Formula Sheet")) &&
    text.includes("Textbook References") && !text.includes("14-Week Study Plan"));
}
console.log("notes pdfs:", notesInfo.join(" | "));
// DSA: algorithm + example code + output after every concept (25)
{
  const dsContent = c2.subjects.find((s: any) => s.id === "data-structures");
  const dsConcepts = dsContent.modules.flatMap((m: any) => m.concepts);
  check("DSA all 25 concepts have algorithm>=3 + code + output in content API",
    dsConcepts.length === 25 && dsConcepts.every((c: any) =>
      Array.isArray(c.algorithm) && c.algorithm.length >= 3 &&
      c.code && c.code.includes("#include <stdio.h>") && c.output),
    dsConcepts.filter((c: any) => !c.algorithm).map((c: any) => c.term).join(","));
  check("non-DSA subjects have no algorithm/code boxes",
    c2.subjects.filter((s: any) => s.id !== "data-structures")
      .every((s: any) => s.modules.every((m: any) => m.concepts.every((c: any) => !c.algorithm && !c.code))));
  check("client lesson renders Algorithm/Example Code/Output only when present",
    clientJs.includes("c.algorithm ?") && clientJs.includes("<b>Algorithm</b>") &&
    clientJs.includes("Example Code (C)") && clientJs.includes("<b>Output</b>"));
  res = await req("/api/notes/data-structures.pdf", {}, cookieB);
  const dsPdfText = pdfPlainText(await res.text());
  check("DS notes PDF: Algorithm + Example Code + Output for all 25 concepts",
    (dsPdfText.match(/Example Code \(C\)/g) || []).length === 25 &&
    (dsPdfText.match(/Algorithm:/g) || []).length === 25 &&
    dsPdfText.includes("Popped: 20") && dsPdfText.includes("Node data = 10") &&
    dsPdfText.includes("Pop: 30") && dsPdfText.includes("30 found at index 2") &&
    dsPdfText.includes("Root: 50, Left: 30, Right: 70") &&
    dsPdfText.includes("KWL Chart - Data Structures"));
}
res = await req("/api/notes/nope-subject.pdf", {}, cookieB);
check("notes pdf unknown subject 404", res.status === 404 && (await res.json()).ok === false);
res = await req("/api/notes.pdf");
const oldNotes = await res.json();
check("old combined /api/notes.pdf gone (404 JSON pointing to per-subject)",
  res.status === 404 && oldNotes.ok === false && oldNotes.subjects?.length === 10 &&
  oldNotes.subjects.every((x: any) => x.url === `/api/notes/${x.id}.pdf`));
check("client per-subject notes links, no all-subjects link",
  clientJs.includes("/api/notes/${s.id}.pdf") && clientJs.includes("separate for each subject") &&
  clientJs.includes("Download ${esc(s.name)} Notes PDF") &&
  !clientJs.includes('"/api/notes.pdf"') && !clientJs.includes("all 10 subjects"));
// Notes download loop fix: one tap = at most one download, even on cold start.
check("client notes download handler: data attr, preventDefault, in-flight guard, pdf check, retry, no auto-navigation",
  (clientJs.match(/data-notes-download/g) || []).length >= 3 &&
  clientJs.includes('data-filename="btech-hons-rvu-${s.id}-notes.pdf"') &&
  clientJs.includes("a[data-notes-download]") && clientJs.includes("e.preventDefault()") &&
  clientJs.includes("notesDownloadInFlight") && clientJs.includes("if (notesDownloadInFlight) return") &&
  clientJs.includes("Preparing PDF... please wait") &&
  clientJs.includes("Server waking up... please wait, do not tap again") &&
  clientJs.includes('ct.toLowerCase().includes("application/pdf")') &&
  clientJs.includes('head === "%PDF"') && clientJs.includes("90000") && clientJs.includes("await sleep(3000)") &&
  clientJs.includes("Server did not wake up. Please wait 1 minute and tap download again.") &&
  clientJs.includes("URL.createObjectURL(blob)") && clientJs.includes("URL.revokeObjectURL(objectUrl)") &&
  clientJs.includes('fetch("/healthz"') &&
  !/location\s*=\s*link\.href|location\.href\s*=|window\.open\(link/.test(clientJs));
{
  // Logic test: 502 wake page first, then real PDF -> retries, returns one blob.
  const start = clientJs.indexOf("// notes-download-start");
  const end = clientJs.indexOf("// notes-download-end");
  const fnSrc = clientJs.slice(start, end);
  const fetchNotesPdf = new Function(`${fnSrc}; return fetchNotesPdf;`)();
  let calls = 0; const statuses: string[] = [];
  const stubFetch = async () => {
    calls++;
    if (calls === 1) return new Response("<html>waking up</html>", { status: 502, headers: { "content-type": "text/html" } });
    return new Response("%PDF-1.4 fake", { status: 200, headers: { "content-type": "application/pdf" } });
  };
  const blob = await fetchNotesPdf("/api/notes/data-structures.pdf", (s: string) => statuses.push(s),
    { fetch: stubFetch, sleep: async () => {} });
  check("notes fetch retries 502 wake page then returns single PDF blob",
    calls === 2 && blob.type.includes("application/pdf") && (await blob.text()).startsWith("%PDF") &&
    statuses.some((s) => s.includes("Server waking up")));
  let calls2 = 0;
  const htmlOnlyFetch = async () => { calls2++; return new Response("<html>wake</html>", { status: 503, headers: { "content-type": "text/html" } }); };
  let t = 0;
  let threw = false;
  try {
    await fetchNotesPdf("/api/notes/dbms.pdf", null,
      { fetch: htmlOnlyFetch, sleep: async () => {}, now: () => (t += 30000) });
  } catch { threw = true; }
  check("notes fetch never returns wake-page HTML, gives up after deadline", threw && calls2 >= 2);
}
// KWL chart: saved per user per subject, isolated, validated, no XP
check("client KWL chart on subject page",
  clientJs.includes("KWL Chart") && clientJs.includes("What I Know") &&
  clientJs.includes("What I Want to Know") && clientJs.includes("What I Learned") &&
  clientJs.includes('id="kwlKnow"') && clientJs.includes('id="kwlSave"') &&
  clientJs.includes("/api/kwl") && clientJs.includes("Saved ✅"));
res = await req("/api/kwl", { body: { subjectId: "data-structures", know: "x", want: "y", learned: "z" } });
check("kwl unauthenticated rejected", res.status === 401, `got ${res.status}`);
const cookieKwlA = cookieOf(await req("/api/auth/login", { body: { email: "one@example.com", password: "newpassword123" } }));
res = await req("/api/kwl", { body: { subjectId: "data-structures", know: "I know arrays", want: "Learn trees", learned: "" } }, cookieKwlA);
const kwlSave = await res.json();
check("kwl save A + in state", res.status === 200 && kwlSave.kwl["data-structures"].know === "I know arrays" &&
  kwlSave.kwl["data-structures"].want === "Learn trees");
res = await req("/api/me", {}, cookieB);
check("kwl isolation: user B does not see user A chart", !(await res.json()).kwl?.["data-structures"]);
res = await req("/api/kwl", { body: { subjectId: "data-structures", know: "B knows lists", want: "", learned: "B learned stacks" } }, cookieB);
check("kwl save B own chart", res.status === 200 && (await res.json()).kwl["data-structures"].know === "B knows lists");
res = await req("/api/me", {}, cookieKwlA);
const kwlAState = await res.json();
check("kwl isolation: user A chart unchanged by B", kwlAState.kwl["data-structures"].know === "I know arrays" &&
  kwlAState.kwl["data-structures"].learned === "");
res = await req("/api/kwl", { body: { subjectId: "nope-subject", know: "x", want: "", learned: "" } }, cookieKwlA);
check("kwl unknown subject rejected", res.status === 404, `got ${res.status}`);
res = await req("/api/kwl", { body: { subjectId: "dbms", know: "x".repeat(2001), want: "", learned: "" } }, cookieKwlA);
check("kwl length limit 2000 rejected", res.status === 400, `got ${res.status}`);
res = await req("/api/kwl", { body: { subjectId: "dbms", know: "x".repeat(2000), want: "", learned: "" } }, cookieKwlA);
check("kwl exactly 2000 chars accepted", res.status === 200, `got ${res.status}`);
const cookieC = cookieOf(await req("/api/auth/login",{body:{email:"two@example.com",password:"password456"}}));
res = await req("/api/tutor",{body:{question:"What is eigenvalue?"}},cookieC);
const tut = await res.json();
check("tutor offline answer, quota not burned", res.status===200 && tut.mode==="offline" && tut.answer.includes("det(A") && tut.usedToday===0, JSON.stringify(tut));
res = await req("/api/tutor",{body:{question:"stack vs queue"}},cookieC);
check("tutor stack answer", (await res.json()).answer.includes("LIFO"));
// Strengthened tutor retry/fallback (mocked Gemini, no real network)
{
  const okBody = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Retry answer." }] } }] }), { status: 200 });
  const noSleep = async () => {};
  process.env.GEMINI_API_KEY = "test-gemini-key-not-real";
  delete process.env.GEMINI_MODEL;
  const urls503: string[] = []; let sleeps503 = 0; const hdrs503: any[] = [];
  const ans503 = await askGeminiText("q", {
    sleepFn: async () => { sleeps503++; },
    fetchFn: (async (url: any, init: any) => { urls503.push(String(url)); hdrs503.push(init.headers); return urls503.length === 1 ? new Response("busy", { status: 503 }) : okBody(); }) as typeof fetch,
  });
  check("tutor 503 auto-retries same model then succeeds", ans503 === "Retry answer."
    && urls503.length === 2 && urls503[0] === urls503[1]
    && urls503[0].includes("gemini-3.5-flash-lite") && sleeps503 === 1
    && hdrs503[0]["x-goog-api-key"] === "test-gemini-key-not-real"
    && !urls503[0].includes("test-gemini-key"), urls503.join(" | "));
  const urlsTimeout: string[] = [];
  const ansTimeout = await askGeminiText("q", {
    sleepFn: noSleep,
    fetchFn: (async (url: any) => {
      urlsTimeout.push(String(url));
      if (urlsTimeout.length === 1) { const e:any = new Error("timed out"); e.name = "TimeoutError"; throw e; }
      return okBody();
    }) as typeof fetch,
  });
  check("tutor timeout falls to next fallback model", ansTimeout === "Retry answer."
    && urlsTimeout.length === 2 && urlsTimeout[0].includes("gemini-3.5-flash-lite")
    && urlsTimeout[1].includes("gemini-3.1-flash-lite"), urlsTimeout.join(" | "));
  const urls429: string[] = []; let threw429 = false;
  try {
    await askGeminiText("q", {
      sleepFn: noSleep,
      fetchFn: (async (url: any) => { urls429.push(String(url)); return new Response("quota", { status: 429 }); }) as typeof fetch,
    });
  } catch { threw429 = true; }
  check("tutor 429 no tight retry, fallbacks once each", threw429
    && urls429.length === 4 && new Set(urls429).size === 4
    && urls429.some((u) => u.includes("gemini-2.5-flash-lite"))
    && urls429.some((u) => u.includes("gemini-flash-lite-latest")), urls429.join(" | "));
  let callsAll = 0; let threwAll = false;
  try {
    await askGeminiText("q", {
      sleepFn: noSleep,
      fetchFn: (async () => { callsAll++; return new Response("busy", { status: 503 }); }) as unknown as typeof fetch,
    });
  } catch { threwAll = true; }
  check("tutor all-503 retries once per model then gives up", threwAll && callsAll === 8, String(callsAll));
  // API level: 503 then success = gemini mode, quota counts once;
  // all-429 = offline answer, quota not burned.
  const realFetch = globalThis.fetch;
  let apiCalls = 0;
  globalThis.fetch = (async () => { apiCalls++; return apiCalls === 1 ? new Response("busy", { status: 503 }) : okBody(); }) as unknown as typeof fetch;
  res = await req("/api/tutor",{body:{question:"What is a stack?"}},cookieC);
  const tutRetry = await res.json();
  check("tutor API 503 retry success, quota counts once", res.status===200
    && tutRetry.mode==="gemini" && tutRetry.usedToday===1 && apiCalls===2, JSON.stringify(tutRetry));
  globalThis.fetch = (async () => new Response("quota", { status: 429 })) as unknown as typeof fetch;
  res = await req("/api/tutor",{body:{question:"What is eigenvalue?"}},cookieC);
  const tutOffline2 = await res.json();
  check("tutor API all-fail offline, quota not burned", res.status===200
    && tutOffline2.mode==="offline" && tutOffline2.usedToday===1, JSON.stringify(tutOffline2));
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
}
res = await req("/api/mock/start",{body:{}},cookieC);
const mockStart = await res.json();
check("mock 20 fresh questions no answers", mockStart.questions.length===20 && mockStart.questions.every((q:any)=>q.answer===undefined));
res = await req("/api/mock/submit",{body:{items:[{choice:0}]}},cookieC);
check("mock submit without server attempt rejected (1-question farming)", res.status===400, `got ${res.status}`);
const mockItems = mockStart.questions.map((q:any)=>({choice:SUBJECTS.find((s:any)=>s.id===q.subjectId).quiz[q.qIndex].answer}));
res = await req("/api/mock/submit",{body:{attemptId:mockStart.attemptId,items:mockItems}},cookieC);
const mockRes = await res.json();
check("mock 100% pass 80 rule", mockRes.percent===100 && mockRes.passed===true);
res = await req("/api/code/check",{body:{challengeId:"sql-select",code:"SELECT name, marks FROM students WHERE marks > 80;"}},cookieC);
const codeRes = await res.json();
check("sql coding passed + xp", codeRes.passed===true && codeRes.codeDone.includes("sql-select"));
res = await req("/api/code/check",{body:{challengeId:"ds-stack",code:"hello"}},cookieC);
check("bad code rejected with checks", (await res.json()).passed===false);
// Coding checker: output/values are really checked, comments do not count.
const codeCheck = async (challengeId:string, code:string) =>
  (await req("/api/code/check",{body:{challengeId,code}},cookieC)).json();
const xpCodeBefore=(await (await req("/api/me",{},cookieC)).json()).xp;
// Reported bug: push 1, push 2, pop, print -> prints 2, must FAIL (expected 20).
let cc = await codeCheck("ds-stack","stack = []\nstack.append(1)\nstack.append(2)\nitem = stack.pop()\nprint(item)");
check("ds-stack wrong values fail with actual output 2, no XP/codeDone",
  cc.passed===false && cc.output==="2" && cc.expected==="20" &&
  cc.checks.some((x:any)=>!x.ok && x.label.includes("output is 20") && x.label.includes("prints 2")) &&
  !cc.codeDone.includes("ds-stack") && cc.xp===xpCodeBefore, JSON.stringify(cc.checks));
cc = await codeCheck("ds-stack","stack = []\n# push 10, push 20\n# pop and print\nprint(20)");
check("ds-stack print(20) cheat + comment keywords fail", cc.passed===false && !cc.codeDone.includes("ds-stack"), JSON.stringify(cc.checks));
cc = await codeCheck("ds-stack","# stack.append(10)\n# stack.append(20)\n# print(stack.pop())");
check("ds-stack comment-only code fails", cc.passed===false && cc.output==="no output", JSON.stringify(cc.checks));
cc = await codeCheck("ds-stack","stack = []\nstack.append(10)\nstack.append(20)\nitem = stack.pop()\nprint(item)");
check("ds-stack correct push 10/20 pop print passes output 20 +40 XP",
  cc.passed===true && cc.output==="20" && cc.codeDone.includes("ds-stack") && cc.xp===xpCodeBefore+40, JSON.stringify(cc.checks));
cc = await codeCheck("ds-stack","x = 10\nstack = []\nstack.push(x)\nstack.push(20)\nprint(stack.pop())");
check("ds-stack variable value + direct print(pop) passes, XP once", cc.passed===true && cc.output==="20" && cc.xp===xpCodeBefore+40);
cc = await codeCheck("ds-queue","queue = []\nqueue.append(7)\nqueue.append(5)\nitem = queue.pop(0)\nprint(item)");
check("ds-queue wrong order fails with actual output 7", cc.passed===false && cc.output==="7" && !cc.codeDone.includes("ds-queue"), JSON.stringify(cc.checks));
cc = await codeCheck("ds-queue","queue = []\nqueue.enqueue(5)\nqueue.enqueue(7)\nitem = queue.dequeue()\nprint(item)");
check("ds-queue correct enqueue 5/7 dequeue print passes output 5", cc.passed===true && cc.output==="5" && cc.codeDone.includes("ds-queue"), JSON.stringify(cc.checks));
cc = await codeCheck("sql-insert","INSERT INTO students VALUES (2, 'Ravi', 50);");
check("sql-insert wrong values fail", cc.passed===false && !cc.codeDone.includes("sql-insert"), JSON.stringify(cc.checks));
cc = await codeCheck("sql-insert","INSERT INTO students VALUES (1, 'Asha', 90);");
check("sql-insert exact values pass", cc.passed===true && cc.codeDone.includes("sql-insert"));
cc = await codeCheck("sql-update","UPDATE students SET marks = 50 WHERE id = 2;");
check("sql-update wrong values fail", cc.passed===false && !cc.codeDone.includes("sql-update"), JSON.stringify(cc.checks));
cc = await codeCheck("sql-select","SELECT name, marks FROM students WHERE marks > 80;");
check("sql-select correct still passes with output", cc.passed===true && cc.output==="Only students with marks above 80");
cc = await codeCheck("ds-linked","class Node:\n    def __init__(self):\n        self.data = 5\n        self.next = None\nnode = Node()");
check("ds-linked data=5 fails", cc.passed===false && !cc.codeDone.includes("ds-linked"), JSON.stringify(cc.checks));
cc = await codeCheck("ds-linked","class Node:\n    def __init__(self, data):\n        self.data = data\n        self.next = None\nnode = Node(10)");
check("ds-linked Node(10) next=None passes", cc.passed===true && cc.codeDone.includes("ds-linked"), JSON.stringify(cc.checks));
check("client coding UI shows steps+output checked, your/expected output",
  clientJs.includes("Code steps AND output are checked") && clientJs.includes("Expected output:") &&
  !clientJs.includes("Expected output idea") && clientJs.includes("Your output:") && clientJs.includes("r.output"));


check("pyq links archive search urls (paper routes 404 on archive)", Array.isArray(c2.pyqLinks) && c2.pyqLinks.length===13 && c2.pyqLinks.every((p:any)=>/^https:\/\/mnemos-zero\.kiseki-kiroku\.workers\.dev\/search\?q=PAP-\d+$/.test(p.url)) && c2.pyqArchive.endsWith("/search?sem=2"));
res = await req("/api/pyq/start",{body:{subjectId:"linear-algebra"}},cookieC);
const pyqStart = await res.json();
check("pyq practice subject questions no answers", pyqStart.questions.length===6 && pyqStart.questions.every((q:any)=>q.answer===undefined && q.subjectId==="linear-algebra"));
const { PYQ_PRACTICE } = await import("../server/src/features");
res = await req("/api/pyq/submit",{body:{items:[{choice:0}]}},cookieC);
check("pyq submit without server attempt rejected (farming)", res.status===400, `got ${res.status}`);
const pyqItems = pyqStart.questions.map((q:any)=>({choice:PYQ_PRACTICE[q.qIndex].answer}));
res = await req("/api/pyq/submit",{body:{attemptId:pyqStart.attemptId,items:pyqItems}},cookieC);
const pyqRes = await res.json();
check("pyq practice 100% pass 80 rule + explanations", pyqRes.percent===100 && pyqRes.passed===true && pyqRes.results.every((r:any)=>r.explain));
check("hard PYQ: 6 per subject, 60 total, PYQ-style labelled", PYQ_PRACTICE.length===60 &&
  SUBJECTS.every((s:any)=>PYQ_PRACTICE.filter((q:any)=>q.subjectId===s.id).length===6) &&
  PYQ_PRACTICE.every((q:any)=>q.q.startsWith("PYQ-style:")));
check("hard PYQ: 4 unique options, valid answer, explanation, no dup per subject",
  PYQ_PRACTICE.every((q:any)=>new Set(q.options).size===4 && q.answer>=0 && q.answer<=3 && q.explain.length>=30) &&
  SUBJECTS.every((s:any)=>{const qs=PYQ_PRACTICE.filter((q:any)=>q.subjectId===s.id);return new Set(qs.map((q:any)=>q.q)).size===qs.length;}));
check("hard PYQ: answer positions balanced 15 each letter",
  ansDist(PYQ_PRACTICE).every((n:number)=>n===15), JSON.stringify(ansDist(PYQ_PRACTICE)));
check("client hard quiz wording on quiz/mock/pyq pages",
  clientJs.includes("Hard Quiz — application and calculation questions. Take your time.") &&
  clientJs.includes("Hard exam-level questions"));

// Maths: 45 practice questions Easy/Medium/Hard with solutions, LA only
{
  const la = c2.subjects.find((s: any) => s.id === "linear-algebra");
  const allQ = la.modules.flatMap((m: any) => m.mathsPractice || []);
  check("maths 45 practice questions, 9/module, 3 per level, solutions present",
    allQ.length === 45 && la.modules.every((m: any) =>
      m.mathsPractice.length === 9 &&
      ["Easy", "Medium", "Hard"].every((lv: string) => m.mathsPractice.filter((q: any) => q.level === lv).length === 3)) &&
    allQ.every((q: any) => q.q && q.solution && q.solution.includes("Answer:")));
  check("maths practice only on linear algebra, not other subjects",
    c2.subjects.filter((s: any) => s.id !== "linear-algebra")
      .every((s: any) => s.modules.every((m: any) => !m.mathsPractice)));
  check("client maths short notes + Practice Questions + Show solution",
    clientJs.includes("Short Notes") && clientJs.includes("Practice Questions — Easy / Medium / Hard") &&
    clientJs.includes("Show solution") && clientJs.includes("isMaths"));
}
// Labs from shared syllabus PDF
check("labs total 40 required only (DS 9 + DBMS 11 + OS 11 + Digital 9)", Array.isArray(c2.labs) && c2.labs.length===40, `got ${c2.labs?.length}`);
const labCounts=Object.fromEntries(SUBJECTS.map((s:any)=>[s.id,c2.labs.filter((l:any)=>l.subjectId===s.id).length]));
check("lab counts per subject",
  labCounts["data-structures"]===9&&labCounts["dbms"]===11&&labCounts["operating-systems"]===11&&labCounts["digital-circuits"]===9&&["linear-algebra","entrepreneurial-mindset","engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>labCounts[id]===0),
  JSON.stringify(labCounts));
check("non-lab subjects keep lessons/quiz/references, labs hidden in content", ["linear-algebra","entrepreneurial-mindset","engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>{const x=c2.subjects.find((y:any)=>y.id===id);return x&&x.modules.length===5&&x.quiz.length===8&&x.flashcards.length===8&&(!x.labs||x.labs.length===0)&&c2.references[id];})&&clientJs.includes("labSubjects")&&clientJs.includes("Required lab subjects only"));
check("every lab aim steps expected viva", c2.labs.every((l:any)=>l.title&&l.aim&&l.steps.length>=3&&l.expected&&l.viva.length>=2));
check("client labs page/menu/home", clientJs.includes("labsView")&&clientJs.includes('"/labs"')&&clientJs.includes("Labs & Practicals"));
const xpBefore=(await (await req("/api/me",{},cookieC)).json()).xp;
res=await req("/api/labs/complete",{body:{labId:"data-structures:8",done:true}},cookieC);
const labRes=await res.json();
check("mark lab complete saved +30 XP", res.status===200&&labRes.labsDone.includes("data-structures:8")&&labRes.xp===xpBefore+30, JSON.stringify(labRes.xp-xpBefore));
res=await req("/api/labs/complete",{body:{labId:"data-structures:8",done:true}},cookieC);
check("lab XP only once", (await res.json()).xp===xpBefore+30);
res=await req("/api/labs/complete",{body:{labId:"nope:1",done:true}},cookieC);
check("unknown lab rejected", res.status===404);
res=await req("/api/labs/complete",{body:{labId:"linear-algebra:1",done:true}},cookieC);
check("removed subject lab rejected", res.status===404);

// In-lab terminal: steps AND output/values checked, own work required
check("every lab has terminal task/hint/starter/expected, checks not leaked",
  c2.labs.every((l:any)=>l.terminal&&l.terminal.task&&l.terminal.hint&&l.terminal.starter!==undefined&&l.terminal.expected&&l.terminal.checks===undefined));
check("client lab terminal UI", clientJs.includes("labDetailView")&&clientJs.includes("@btech-lab")&&clientJs.includes("Run / Check")&&clientJs.includes("/api/labs/check"));
check("every lab full program algorithm sample explanation", c2.labs.every((l:any)=>l.program&&l.program.split("\n").length>=18&&l.algorithm.length>=4&&l.sampleInput&&l.sampleOutput&&l.explanation.length>=3&&l.terminal.starter===l.program),
  JSON.stringify(c2.labs.filter((l:any)=>!l.program||l.program.split("\n").length<18).map((l:any)=>l.id)));
check("DS stack full C program like example", (()=>{const st=c2.labs.find((l:any)=>l.id==="data-structures:3");return st.program.includes("#include <stdio.h>")&&st.program.includes("#define MAX")&&/overflow/i.test(st.program)&&/underflow/i.test(st.program);})());
check("leetcode split screen left question right compiler", clientJs.includes("lab-split")&&clientJs.includes("lab-left")&&clientJs.includes("lab-right")&&clientJs.includes("Output Console")&&clientJs.includes("/lab/"));
check("references legal links 54 books", (()=>{const all=Object.values(c2.references).flatMap((r:any)=>[...r.textBooks,...r.referenceBooks]);const linked=all.filter((b:any)=>b.link);return all.length===54&&linked.length===51&&all.filter((b:any)=>b.linkType==="Free PDF").length===2&&linked.every((b:any)=>/^https?:\/\//.test(b.link)&&["Free PDF","Publisher","Library"].includes(b.linkType))&&!linked.some((b:any)=>/pdfdrive|oceanofpdf|z-lib|scribd|dokumen/i.test(b.link))&&clientJs.includes("Search in college library")&&clientJs.includes("Free PDF");})());
check("references all subjects from syllabus PDF", c2.references&&SUBJECTS.every((x:any)=>c2.references[x.id]&&Array.isArray(c2.references[x.id].textBooks)&&Array.isArray(c2.references[x.id].referenceBooks))&&clientJs.includes("referencesView")&&clientJs.includes("Textbook References")&&clientJs.includes("Not listed in syllabus PDF"));
const labCheckApi = async (labId:string, code:string) =>
  (await req("/api/labs/check",{body:{labId,code}},cookieC)).json();
const xpLabBefore=(await (await req("/api/me",{},cookieC)).json()).xp;
let labCheck = await labCheckApi("data-structures:1", LAB_CORRECT["data-structures:1"]);
check("DS factorial lab pass output 120 marks complete +30 XP",
  labCheck.passed===true&&labCheck.output==="120"&&labCheck.expected.includes("120")&&
  labCheck.labsDone.includes("data-structures:1")&&labCheck.xp===xpLabBefore+30, JSON.stringify(labCheck.checks));
labCheck = await labCheckApi("data-structures:1", LAB_CORRECT["data-structures:1"]);
check("lab terminal XP only once", labCheck.xp===xpLabBefore+30);
labCheck = await labCheckApi("data-structures:3", "stack = []\nstack.append(1)\nstack.append(2)\nitem = stack.pop()\nprint(item)\nprint(stack[-1])");
check("DS stack lab wrong values fail with actual output, no completion",
  labCheck.passed===false&&labCheck.output==="Popped 2"&&!labCheck.labsDone.includes("data-structures:3"), JSON.stringify(labCheck.checks));
// Every lab: unchanged starter fails, comment-only fails, whitespace-only
// fails, correct fixture passes, wrong-value fixture fails.
const labFailures: string[] = [];
for (const lab of LABS) {
  const unchanged = await labCheckApi(lab.id, lab.program);
  const commentOnly = await labCheckApi(lab.id, lab.program + "\n// my values: push 11\n// my values: push 22\n# comment\n-- comment");
  const whitespace = await labCheckApi(lab.id, lab.program.replace(/\n/g, "\n   "));
  const correct = await labCheckApi(lab.id, LAB_CORRECT[lab.id] || "");
  const wrong = await labCheckApi(lab.id, LAB_WRONG[lab.id] || "");
  if (unchanged.passed || commentOnly.passed || whitespace.passed || !correct.passed || wrong.passed)
    labFailures.push(`${lab.id} unchanged=${unchanged.passed} comment=${commentOnly.passed} ws=${whitespace.passed} correct=${correct.passed} wrong=${wrong.passed} correctFailed=${correct.checks.filter((x:any)=>!x.ok).map((x:any)=>x.label).join("|")}`);
}
check("all 40 labs: unchanged/comment/whitespace fail, correct passes, wrong values fail",
  labFailures.length===0, labFailures.join(" ; "));
// Full program + 2 meaningful test lines passes (menu/input labs)
const stackLab=c2.labs.find((l:any)=>l.id==="data-structures:3");
labCheck = await labCheckApi("data-structures:3", stackLab.program+"\n// my values: push 11\n// my values: push 22");
check("full program + comment-only lines does NOT pass (reversed old bug)", labCheck.passed===false);
labCheck = await labCheckApi("data-structures:3", stackLab.program+"\npush(10);\npush(20);\npop();\npeek();");
check("full program + meaningful test lines push 10/20 passes", labCheck.passed===true, JSON.stringify(labCheck.checks));
labCheck = await labCheckApi("data-structures:3", "hello world");
check("bad lab code rejected with checks + output/expected", labCheck.passed===false&&labCheck.checks.some((x:any)=>!x.ok)&&!!labCheck.output&&!!labCheck.expected);
res=await req("/api/labs/check",{body:{labId:"nope:1",code:"x"}},cookieC);
check("unknown lab check rejected", res.status===404);

// Admin page/API: only ADMIN_EMAILS (default amithp1529@gmail.com)
res=await req("/api/admin/users");
check("admin API rejects unauthenticated (403)", res.status===403, `got ${res.status}`);
res=await req("/api/admin/users",{},cookieC);
check("admin API rejects non-admin user (403)", res.status===403, `got ${res.status}`);
res=await req("/api/admin/users.csv",{},cookieC);
check("admin CSV rejects non-admin user (403)", res.status===403, `got ${res.status}`);
check("non-admin state hides admin flag", (await (await req("/api/me",{},cookieC)).json()).user.isAdmin===false);
const meNormal=(await (await req("/api/me",{},cookieC)).json()).user;
check("normal student is not Master ID", meNormal.isMaster===false&&meNormal.role==="student", JSON.stringify(meNormal));
res=await req("/api/auth/register",{body:{name:"Amith Admin",email:"amithp1529@gmail.com",password:"adminpassword123",paceHours:3}});
const cookieAdmin=cookieOf(res);
const adminReg=await res.json();
check("admin register flagged isAdmin", res.status===201&&adminReg.user.isAdmin===true, JSON.stringify(adminReg.user));
check("owner account flagged Master ID in profile payload", adminReg.user.isMaster===true&&adminReg.user.role==="master", JSON.stringify(adminReg.user));
const meMaster=(await (await req("/api/me",{},cookieAdmin)).json()).user;
check("Master ID flag in /api/me session state", meMaster.isMaster===true&&meMaster.role==="master"&&meMaster.isAdmin===true, JSON.stringify(meMaster));
res=await req("/api/admin/users",{},cookieAdmin);
const adminData=await res.json();
check("admin users list totals + fields", res.status===200&&adminData.totalUsers>=2&&adminData.users.every((u:any)=>u.name&&u.email&&u.joinedAt&&u.lastActivityAt&&typeof u.xp==="number"&&typeof u.lessonsDone==="number"&&typeof u.labsDone==="number"&&typeof u.streak==="number"), JSON.stringify(adminData).slice(0,300));
check("admin totals: Total Users excludes Master ID, master shown separately",
  adminData.totalUsers===adminData.users.filter((u:any)=>!u.isMaster).length &&
  adminData.masterCount===1 && adminData.masters.length===1 && adminData.masters[0].name==="Amith Admin" &&
  adminData.totalUsers===adminData.users.length-1,
  JSON.stringify({totalUsers:adminData.totalUsers,masterCount:adminData.masterCount,rows:adminData.users.length}));
check("admin table payload badges only master row",
  adminData.users.filter((u:any)=>u.isMaster).length===1 &&
  adminData.users.find((u:any)=>u.email==="amithp1529@gmail.com")?.role==="master" &&
  adminData.users.filter((u:any)=>u.email!=="amithp1529@gmail.com").every((u:any)=>u.isMaster===false&&u.role==="student"));
check("admin list progress counts for user two", (()=>{const u=adminData.users.find((x:any)=>x.email==="two@example.com");return u&&u.xp>0&&u.labsDone>=2&&u.streak>=1;})());
check("admin API never leaks password/recovery hashes", !JSON.stringify(adminData).includes("password")&&!JSON.stringify(adminData).includes("recovery")&&!JSON.stringify(adminData).includes("pbkdf2"));
res=await req("/api/admin/users.csv",{},cookieAdmin);
const adminCsv=await res.text();
check("admin CSV export", res.status===200&&adminCsv.startsWith("Name,Email,Joined,Last Activity,XP,Lessons Done,Labs Done,Streak (days),Role")&&adminCsv.includes("two@example.com")&&!adminCsv.includes("pbkdf2"));
check("admin CSV Role column marks Master ID row only",
  adminCsv.split("\r\n").filter((l:string)=>l.includes('"Master ID"')).length===1 &&
  adminCsv.split("\r\n").find((l:string)=>l.includes("amithp1529@gmail.com"))?.includes('"Master ID"') &&
  adminCsv.split("\r\n").find((l:string)=>l.includes("two@example.com"))?.includes('"Student"'));
check("client admin page hidden unless isAdmin + search/sort/csv", clientJs.includes("adminView")&&clientJs.includes("ME?.user?.isAdmin")&&clientJs.includes('"/admin"')&&clientJs.includes("adminSearch")&&clientJs.includes("data-sort")&&clientJs.includes("Export CSV"));
check("client Master ID badge from server flag (drawer/header/profile/admin/leaderboard), no hardcoded owner email",
  clientJs.includes("👑 Master ID")&&clientJs.includes("masterBadge(ME.user.isMaster)")&&
  clientJs.includes("masterBadge(u.isMaster)")&&clientJs.includes("masterBadge(r.isMaster)")&&
  clientJs.includes("drawer-account")&&clientJs.includes("Students only")&&
  !clientJs.includes("amithp1529@gmail.com"));


// --- Email verification + 2FA ---
check("no Brevo env: verification not enforced, signup not locked out",
  (await (await req("/api/me",{},cookieC)).json()).user.emailVerificationEnforced===false);
const sentCodes: Record<string,string> = {};
const handle2 = createApp(db, { sendVerificationEmail: async (email: string, code: string) => { sentCodes[email]=code; } });
const req2 = (path: string, opts: any = {}, cookie = "") =>
  handle2(new Request(`http://test${path}`, {
    method: opts.method || (opts.body ? "POST" : "GET"),
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }));
res = await req2("/api/auth/register",{body:{name:"Verify Me",email:"verify@example.com",password:"verifypassword1",paceHours:2}});
const regV = await res.json(); const cookieV = cookieOf(res);
check("register sends 6-digit verification code", res.status===201&&regV.needsEmailVerification===true&&regV.emailSent===true&&/^\d{6}$/.test(sentCodes["verify@example.com"]||""), JSON.stringify(regV));
check("unverified user flagged in state", (await (await req2("/api/me",{},cookieV)).json()).user.emailVerified===false);
res = await req2("/api/progress",{body:{lessonId:ds.modules[0].id,done:true}},cookieV);
check("unverified blocked from full access (403)", res.status===403&&(await res.json()).code==="email_unverified");
res = await req2("/api/auth/email/verify",{body:{code:"000000"===sentCodes["verify@example.com"]?"111111":"000000"}},cookieV);
check("wrong verification code rejected", res.status===401);
res = await req2("/api/auth/email/resend",{body:{}},cookieV);
check("resend rate-limited (1 min)", res.status===429, `got ${res.status}`);
res = await req2("/api/auth/email/verify",{body:{code:sentCodes["verify@example.com"]}},cookieV);
check("correct code verifies email", res.status===200&&(await res.json()).user.emailVerified===true);
res = await req2("/api/progress",{body:{lessonId:ds.modules[0].id,done:true}},cookieV);
check("verified user full access", res.status===200);
// code stored hashed only
const vRows = await db.query("SELECT code_hash FROM email_verifications WHERE user_id IN (SELECT id FROM users WHERE email='verify@example.com')");
check("verification code row cleared after verify", vRows.rows.length===0);
// grandfather migration: pre-existing user verified once, new unverified stays unverified on re-migrate
await db.query("UPDATE users SET email_verified_at=NULL WHERE email='two@example.com'");
await db.query("DELETE FROM schema_migrations WHERE name='email_verified_grandfather_v1'");
await migrate(db);
let g = await db.query("SELECT email_verified_at FROM users WHERE email='two@example.com'");
check("grandfather: existing user auto-verified", !!g.rows[0].email_verified_at);
await db.query("UPDATE users SET email_verified_at=NULL WHERE email='verify@example.com'");
await migrate(db);
g = await db.query("SELECT email_verified_at FROM users WHERE email='verify@example.com'");
check("grandfather runs once only (new unverified not auto-verified)", !g.rows[0].email_verified_at);
await db.query("UPDATE users SET email_verified_at=now() WHERE email='verify@example.com'");
// 2FA TOTP
res = await req2("/api/auth/totp/setup",{body:{password:"wrong-password"}},cookieV);
check("2FA setup needs correct password", res.status===401);
res = await req2("/api/auth/totp/setup",{body:{password:"verifypassword1"}},cookieV);
const setup = await res.json();
check("2FA setup returns secret + QR svg + otpauth", res.status===200&&/^[A-Z2-7]{32}$/.test(setup.secret||"")&&setup.qrSvg.includes("<svg")&&setup.otpauthUrl.startsWith("otpauth://totp/"), JSON.stringify(setup).slice(0,200));
const secretRows = await db.query("SELECT totp_pending_enc, totp_secret_enc FROM users WHERE email='verify@example.com'");
check("TOTP secret encrypted at rest (not plain)", String(secretRows.rows[0].totp_pending_enc).startsWith("v1:")&&!String(secretRows.rows[0].totp_pending_enc).includes(setup.secret));
res = await req2("/api/auth/totp/enable",{body:{code:"000000"}},cookieV);
check("2FA enable wrong code rejected", res.status===401);
res = await req2("/api/auth/totp/enable",{body:{code:await totpCode(setup.secret)}},cookieV);
check("2FA enable with app code", res.status===200&&(await res.json()).user.totpEnabled===true);
res = await req2("/api/auth/login",{body:{email:"verify@example.com",password:"verifypassword1"}});
const login2fa = await res.json();
check("login with 2FA asks code, no session yet", res.status===200&&login2fa.needsTotp===true&&!!login2fa.challengeToken&&!cookieOf(res));
res = await req2("/api/auth/login/totp",{body:{challengeToken:login2fa.challengeToken,code:"000000"}});
check("login wrong 2FA code rejected", res.status===401);
res = await req2("/api/auth/login/totp",{body:{challengeToken:login2fa.challengeToken,code:await totpCode(setup.secret)}});
check("login correct 2FA code gives session", res.status===200&&!!cookieOf(res));
const cookieV2 = cookieOf(res);
res = await req2("/api/auth/totp/disable",{body:{password:"wrong-password"}},cookieV2);
check("2FA disable needs correct password", res.status===401);
res = await req2("/api/auth/totp/disable",{body:{password:"verifypassword1"}},cookieV2);
check("2FA disable with password", res.status===200&&(await res.json()).user.totpEnabled===false);
res = await req2("/api/auth/login",{body:{email:"verify@example.com",password:"verifypassword1"}});
check("login normal after 2FA off", res.status===200&&!!cookieOf(res));
check("client verify + 2FA UI", clientJs.includes("verifyEmailView")&&clientJs.includes("/api/auth/email/verify")&&clientJs.includes("needsTotp")&&clientJs.includes("/api/auth/totp/setup")&&clientJs.includes("Two-Factor Authentication"));


// ---- Hackathons (Weekly + Pro) ----
// Week key: ISO week in Asia/Kolkata, resets Monday 00:00 IST
check("hackathon week key Saturday IST", istWeekKey(new Date("2026-12-26T10:00:00Z")) === "2026-W52",
  istWeekKey(new Date("2026-12-26T10:00:00Z")));
check("hackathon week key Sunday 23:59 IST still old week",
  istWeekKey(new Date("2026-12-27T18:29:00Z")) === "2026-W52");
check("hackathon week key Monday 00:01 IST new week",
  istWeekKey(new Date("2026-12-27T18:31:00Z")) === "2026-W53");
check("hackathon week key new year Monday IST",
  istWeekKey(new Date("2027-01-03T19:00:00Z")) === "2027-W01");
const wkA = weeklyQuestions(SUBJECTS, "2026-W52");
const wkB = weeklyQuestions(SUBJECTS, "2026-W52");
check("weekly hackathon deterministic per week",
  JSON.stringify(wkA.map((q) => q.key)) === JSON.stringify(wkB.map((q) => q.key)));
check("weekly hackathon 20 questions, 2 per subject", wkA.length === 20 &&
  SUBJECTS.every((s: any) => wkA.filter((q) => q.subjectId === s.id).length === 2));
check("weekly hackathon set changes next week",
  JSON.stringify(wkA.map((q) => q.key)) !==
  JSON.stringify(weeklyQuestions(SUBJECTS, "2026-W53").map((q) => q.key)));
check("weekly scoring: 20 correct fast = 1000", scoreWeekly(20, 0).score === 1000);
check("weekly scoring: 10 correct half time = 400+100 speed",
  scoreWeekly(10, 900).score === 500 && scoreWeekly(10, 900).speedBonus === 100);
check("weekly scoring: speed bonus needs half correct", scoreWeekly(9, 0).speedBonus === 0);
check("weekly scoring: time-up gets no speed bonus",
  scoreWeekly(20, 1800, true).score === 800 && scoreWeekly(20, 1800, true).speedBonus === 0);
check("hackathon XP tiers", xpForHackathonScore(800) === 200 && xpForHackathonScore(799) === 150 &&
  xpForHackathonScore(600) === 150 && xpForHackathonScore(400) === 100 && xpForHackathonScore(399) === 50);

// Pro challenges: 12 challenges, points sum 1000, checkers verified
check("pro hackathon 12 challenges, points sum 1000",
  PRO_CHALLENGES.length === 12 && PRO_CHALLENGES.reduce((a, c) => a + c.points, 0) === 1000);
const PRO_CORRECT: Record<string, any> = {
  // From-scratch programs with student-chosen names (editor starts blank).
  "pro-ds-stack": "plates = []\nplates.append(15)\nplates.append(25)\nplates.append(35)\nplates.pop()\nremoved = plates.pop()\nprint(removed)",
  "pro-ds-queue": "from collections import deque\nline = deque()\nline.append(11)\nline.append(22)\nline.append(33)\nline.popleft()\nserved = line.popleft()\nprint(served)",
  "pro-sql-select": "SELECT name, marks FROM students WHERE marks >= 75 ORDER BY marks DESC;",
  "pro-sql-insert": "INSERT INTO courses VALUES (101, 'DBMS', 4);",
  "pro-os-rr": "6.67",
  "pro-os-lru": "10",
  "pro-digital-kmap": "A'B' + BC' + AC",
  "pro-digital-8051": "53",
  "pro-la-inverse": "0.8",
  "pro-debug-binary": 0,
  "pro-scenario-dbms": 2,
  "pro-scenario-os": 1,
};
const PRO_WRONG: Record<string, any> = {
  "pro-ds-stack": "stack = []\nstack.append(1)\nstack.append(2)\nstack.append(3)\nstack.pop()\nitem = stack.pop()\nprint(item)",
  "pro-ds-queue": "queue = []\nqueue.append(1)\nqueue.append(2)\nqueue.append(3)\nqueue.pop(0)\nitem = queue.pop(0)\nprint(item)",
  "pro-sql-select": "SELECT name, marks FROM students WHERE marks > 75 ORDER BY marks DESC;",
  "pro-sql-insert": "INSERT INTO courses VALUES (101, 'DBMS', 3);",
  "pro-os-rr": "5",
  "pro-os-lru": "9",
  "pro-digital-kmap": "A'B' + BC'",
  "pro-digital-8051": "35",
  "pro-la-inverse": "0.25",
  "pro-debug-binary": 1,
  "pro-scenario-dbms": 0,
  "pro-scenario-os": 0,
};
check("pro checkers: correct solution passes every challenge",
  PRO_CHALLENGES.every((c) => proAnswerCorrect(c, PRO_CORRECT[c.id])),
  PRO_CHALLENGES.filter((c) => !proAnswerCorrect(c, PRO_CORRECT[c.id])).map((c) => c.id).join(","));
check("pro checkers: wrong values fail every challenge",
  PRO_CHALLENGES.every((c) => !proAnswerCorrect(c, PRO_WRONG[c.id])),
  PRO_CHALLENGES.filter((c) => proAnswerCorrect(c, PRO_WRONG[c.id])).map((c) => c.id).join(","));
check("pro checkers: starter/comment-only fails code+SQL challenges",
  PRO_CHALLENGES.filter((c) => c.kind === "code" || c.kind === "sql")
    .every((c) => checkProChallenge(c, c.starter || "").passed === false &&
      checkProChallenge(c, "// " + String(PRO_CORRECT[c.id]).replace(/\n/g, "\n// ")).passed === false));
// Blank from-scratch editor: no starter code in payload, empty/whitespace fail,
// correct full programs with own names / C / Java style pass.
check("pro code+SQL payloads have blank starter (write from scratch)",
  publicProChallenges().filter((c) => c.kind === "code" || c.kind === "sql")
    .every((c) => c.starter === "" && /from scratch/i.test(c.task)),
  JSON.stringify(publicProChallenges().filter((c) => c.kind === "code" || c.kind === "sql").map((c) => [c.id, c.starter])));
check("pro checkers: empty/whitespace fails code+SQL challenges",
  PRO_CHALLENGES.filter((c) => c.kind === "code" || c.kind === "sql")
    .every((c) => checkProChallenge(c, "").passed === false &&
      checkProChallenge(c, "   \n  ").passed === false));
check("pro checkers: C array-style from-scratch stack+queue pass",
  proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-ds-stack")!,
    "#include <stdio.h>\nint main() { int plates[10]; int top = -1; plates[++top] = 15; plates[++top] = 25; plates[++top] = 35; top--; int removed = plates[top--]; printf(\"%d\", removed); return 0; }") &&
  proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-ds-queue")!,
    "#include <stdio.h>\nint main() { int line[10]; int front = 0; int rear = -1; line[++rear] = 11; line[++rear] = 22; line[++rear] = 33; front++; int served = line[front++]; printf(\"%d\", served); return 0; }"));
check("pro checkers: Java-style from-scratch stack passes, wrong C values fail",
  proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-ds-stack")!,
    "import java.util.Stack;\nclass Main { public static void main(String[] args) { Stack<Integer> plates = new Stack<>(); plates.push(15); plates.push(25); plates.push(35); plates.pop(); int removed = plates.pop(); System.out.println(removed); } }") &&
  !proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-ds-stack")!,
    "int main(){ int s[10]; int top=-1; s[++top]=1; s[++top]=2; s[++top]=3; top--; int r=s[top--]; printf(\"%d\",r); }"));
check("pro kmap accepts other minimal cover + any term order",
  proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-digital-kmap")!, "AB+B'C+A'C'"));
check("pro numeric accepts fraction answer",
  proAnswerCorrect(PRO_CHALLENGES.find((c) => c.id === "pro-la-inverse")!, "4/5"));
check("pro mcq check does not reveal correctness",
  checkProChallenge(PRO_CHALLENGES.find((c) => c.id === "pro-debug-binary")!, 0).passed === null);

// Hackathon API: auth required
res = await req("/api/hackathon/status");
check("hackathon status needs login", res.status === 401);
res = await req("/api/hackathon/start", { body: { mode: "weekly" } });
check("hackathon start needs login", res.status === 401);
res = await req("/api/hackathon/leaderboard?mode=weekly");
check("hackathon leaderboard needs login", res.status === 401);

res = await req("/api/auth/register", { body: { name: "Hack One", email: "hack1@example.com", password: "password123", paceHours: 2 } });
const cookieH1 = cookieOf(res);
res = await req("/api/auth/register", { body: { name: "Hack Two", email: "hack2@example.com", password: "password123", paceHours: 2 } });
const cookieH2 = cookieOf(res);
const thisWeek = istWeekKey();
const weeklyAnswers = weeklyQuestions(SUBJECTS, thisWeek).map((q) => q.answer);

res = await req("/api/hackathon/status", {}, cookieH1);
const hackStatus = await res.json();
check("hackathon status fresh user", hackStatus.weekKey === thisWeek &&
  hackStatus.weekly.scoredDone === false && hackStatus.pro.scoredDone === false);

res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieH1);
const weeklyStart = await res.json();
check("weekly start scored, 20 questions, 30 min, answers stripped",
  weeklyStart.scored === true && weeklyStart.questions.length === 20 &&
  weeklyStart.durationSec === 1800 &&
  weeklyStart.questions.every((q: any) => q.answer === undefined && q.explain === undefined && q.subjectName),
  JSON.stringify(weeklyStart).slice(0, 200));
res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieH1);
const weeklyResume = await res.json();
check("weekly start again resumes same attempt",
  weeklyResume.attemptId === weeklyStart.attemptId && weeklyResume.resumed === true);

res = await req("/api/hackathon/submit",
  { body: { attemptId: weeklyStart.attemptId, answers: weeklyAnswers } }, cookieH1);
const weeklyResult = await res.json();
check("weekly submit all correct scores 800+speed, XP 200",
  weeklyResult.correct === 20 && weeklyResult.score >= 990 && weeklyResult.xpAwarded === 200 &&
  weeklyResult.breakdown.answerPoints === 800 && weeklyResult.results[0].explain,
  JSON.stringify({ score: weeklyResult.score, xp: weeklyResult.xpAwarded }));
check("weekly result state has hackathon summary",
  weeklyResult.hackathon?.weeklyDoneThisWeek === true && weeklyResult.hackathon?.weeklyBest >= 990);
res = await req("/api/hackathon/submit",
  { body: { attemptId: weeklyStart.attemptId, answers: weeklyAnswers } }, cookieH1);
const weeklyResubmit = await res.json();
check("weekly resubmit idempotent, no double XP",
  weeklyResubmit.alreadySubmitted === true && weeklyResubmit.xpAwarded === 0 &&
  weeklyResubmit.xp === weeklyResult.xp && weeklyResubmit.score === weeklyResult.score);

res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieH1);
const weeklyPractice = await res.json();
check("weekly second start is practice", weeklyPractice.scored === false && weeklyPractice.practice === true);
res = await req("/api/hackathon/submit",
  { body: { attemptId: weeklyPractice.attemptId, answers: weeklyAnswers.map((a) => (a + 1) % 4) } }, cookieH1);
const practiceResult = await res.json();
check("weekly practice submit: no XP, scored result untouched",
  practiceResult.xpAwarded === 0 && practiceResult.score === 0 && practiceResult.xp === weeklyResult.xp);

// Second user: half correct, leaderboard ordering + own rank
res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieH2);
const weeklyStart2 = await res.json();
const halfAnswers = weeklyAnswers.map((a, i) => i < 10 ? a : (a + 1) % 4);
res = await req("/api/hackathon/submit",
  { body: { attemptId: weeklyStart2.attemptId, answers: halfAnswers } }, cookieH2);
const weeklyResult2 = await res.json();
check("weekly half correct: 400 + speed bonus, XP tier 150",
  weeklyResult2.correct === 10 && weeklyResult2.score >= 590 && weeklyResult2.score <= 600 &&
  weeklyResult2.xpAwarded === 150, JSON.stringify(weeklyResult2.score));
res = await req("/api/hackathon/leaderboard?mode=weekly", {}, cookieH2);
const lbWeekly = await res.json();
check("weekly leaderboard ordering + own rank",
  lbWeekly.week.top[0].name === "Hack One" && lbWeekly.week.own.rank === 2 &&
  lbWeekly.week.own.score === weeklyResult2.score &&
  lbWeekly.allTime.own.rank === 2 && /All-time best/.test(lbWeekly.allTime.label),
  JSON.stringify(lbWeekly.week));
check("weekly leaderboard has no emails",
  !JSON.stringify(lbWeekly).includes("@example.com"));
check("weekly leaderboard normal entries are not Master ID",
  lbWeekly.week.top.every((r:any)=>r.isMaster===false&&r.role==="student"));
// Master ID on leaderboard: owner submits a scored weekly attempt; other
// students see name + Master ID flag only, never the owner's email.
res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieAdmin);
const masterWeeklyStart = await res.json();
res = await req("/api/hackathon/submit",
  { body: { attemptId: masterWeeklyStart.attemptId, answers: weeklyAnswers } }, cookieAdmin);
check("master weekly submit scored", res.status===200&&(await res.json()).correct===20);
res = await req("/api/hackathon/leaderboard?mode=weekly", {}, cookieH2);
const lbMaster = await res.json();
const masterEntry = lbMaster.week.top.find((r:any)=>r.name==="Amith Admin");
check("leaderboard master entry flagged Master ID (week + all-time)",
  !!masterEntry&&masterEntry.isMaster===true&&masterEntry.role==="master"&&
  lbMaster.allTime.top.find((r:any)=>r.name==="Amith Admin")?.isMaster===true,
  JSON.stringify(lbMaster.week.top));
check("leaderboard master entry exposes no email",
  !JSON.stringify(lbMaster).includes("amithp1529")&&!JSON.stringify(lbMaster).includes("@")&&
  masterEntry.email===undefined);

// Time-up submit: backdate attempt past deadline + grace
res = await req("/api/auth/register", { body: { name: "Hack Three", email: "hack3@example.com", password: "password123", paceHours: 2 } });
const cookieH3 = cookieOf(res);
res = await req("/api/hackathon/start", { body: { mode: "weekly" } }, cookieH3);
const lateStart = await res.json();
await db.query(
  `UPDATE hackathon_attempts SET started_at = now() - interval '31 minutes',
   deadline_at = now() - interval '1 minute' WHERE id = $1`, [lateStart.attemptId]);
res = await req("/api/hackathon/submit",
  { body: { attemptId: lateStart.attemptId, answers: weeklyAnswers } }, cookieH3);
const lateResult = await res.json();
check("weekly late submit scored as time-up, no speed bonus",
  lateResult.timeUp === true && lateResult.score === 800 &&
  lateResult.breakdown.speedBonus === 0 && lateResult.elapsedSec === 1800,
  JSON.stringify({ score: lateResult.score, timeUp: lateResult.timeUp }));

// Pro API flow
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 30 } }, cookieH2);
check("pro invalid duration rejected", res.status === 400);
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 45 } }, cookieH1);
const proStart = await res.json();
check("pro start scored, 12 challenges, answers/expected/hints stripped",
  proStart.scored === true && proStart.durationSec === 2700 && proStart.challenges.length === 12 &&
  proStart.challenges.reduce((a: number, c: any) => a + c.points, 0) === 1000 &&
  proStart.challenges.every((c: any) => c.answer === undefined && c.explain === undefined &&
    c.expected === undefined && c.hint === undefined),
  JSON.stringify(proStart).slice(0, 200));
res = await req("/api/hackathon/pro/check",
  { body: { attemptId: proStart.attemptId, challengeId: "pro-ds-stack", answer: PRO_CORRECT["pro-ds-stack"] } }, cookieH1);
const proCheck = await res.json();
check("pro check correct code passes with checks left",
  proCheck.passed === true && proCheck.checksLeft === 4 && proCheck.output === "25",
  JSON.stringify(proCheck));
res = await req("/api/hackathon/pro/hint",
  { body: { attemptId: proStart.attemptId, challengeId: "pro-os-rr" } }, cookieH1);
const proHint = await res.json();
check("pro hint given with cost", !!proHint.hint && proHint.hintCost === 10 && proHint.alreadyUsed === false);
res = await req("/api/hackathon/pro/hint",
  { body: { attemptId: proStart.attemptId, challengeId: "pro-os-rr" } }, cookieH1);
check("pro hint second time already used (no double cost)", (await res.json()).alreadyUsed === true);
for (let i = 0; i < 5; i++)
  await req("/api/hackathon/pro/check",
    { body: { attemptId: proStart.attemptId, challengeId: "pro-os-lru", answer: "9" } }, cookieH1);
res = await req("/api/hackathon/pro/check",
  { body: { attemptId: proStart.attemptId, challengeId: "pro-os-lru", answer: "10" } }, cookieH1);
check("pro check limit enforced (6th check rejected)", res.status === 429);
res = await req("/api/hackathon/submit",
  { body: { attemptId: proStart.attemptId, answers: PRO_CHALLENGES.map((c) => PRO_CORRECT[c.id]) } }, cookieH1);
const proResult = await res.json();
check("pro submit all correct with 1 hint = 990, XP 200",
  proResult.correct === 12 && proResult.score === 990 && proResult.xpAwarded === 200 &&
  proResult.breakdown.hintCostTotal === 10 && proResult.results[0].expected === "25",
  JSON.stringify({ score: proResult.score, correct: proResult.correct }));
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 120 } }, cookieH1);
const proPractice = await res.json();
check("pro second start is practice", proPractice.practice === true && proPractice.durationSec === 7200);
res = await req("/api/hackathon/submit",
  { body: { attemptId: proPractice.attemptId, answers: PRO_CHALLENGES.map((c) => PRO_CORRECT[c.id]) } }, cookieH1);
const proPracticeResult = await res.json();
check("pro practice submit: no XP, leaderboard score unchanged",
  proPracticeResult.xpAwarded === 0 && proPracticeResult.xp === proResult.xp);
res = await req("/api/hackathon/leaderboard?mode=pro", {}, cookieH1);
const lbPro = await res.json();
check("pro leaderboard own rank 1 with scored 990 (practice excluded)",
  lbPro.week.own.rank === 1 && lbPro.week.own.score === 990 && lbPro.allTime.own.score === 990,
  JSON.stringify(lbPro.week));
res = await req("/api/hackathon/submit",
  { body: { attemptId: proStart.attemptId, answers: [] } }, cookieH2);
check("hackathon attempt isolation: other user cannot submit", res.status === 404);
// Admin-only hackathon reset: students cannot reset themselves
res = await req("/api/admin/hackathon/reset", { body: { email: "hack1@example.com", mode: "pro" } }, cookieH1);
check("hackathon reset rejects non-admin (403)", res.status === 403, `got ${res.status}`);
res = await req("/api/admin/hackathon/reset", { body: { email: "hack1@example.com", mode: "pro" } });
check("hackathon reset rejects unauthenticated (403)", res.status === 403, `got ${res.status}`);
res = await req("/api/admin/hackathon/reset", { body: { email: "hack2@example.com", mode: "pro" } }, cookieAdmin);
check("admin reset with no attempt = clear 404 no-op",
  res.status === 404 && (await res.json()).error.includes("Nothing was reset"));
res = await req("/api/admin/hackathon/reset", { body: { email: "nobody@example.com", mode: "pro" } }, cookieAdmin);
check("admin reset unknown email = 404", res.status === 404);

// In-progress (checking) attempt reset -> fresh scored start allowed.
// Other week attempt + XP for same user must stay untouched.
res = await req("/api/auth/register", { body: { name: "Hack Four", email: "hack4@example.com", password: "password123", paceHours: 2 } });
const cookieH4 = cookieOf(res);
const hack4Id = (await db.query("SELECT id FROM users WHERE email = 'hack4@example.com'")).rows[0].id;
await db.query(
  `INSERT INTO hackathon_attempts (user_id, mode, week_key, scored, duration_sec, deadline_at, submitted_at, score, correct_count, elapsed_sec)
   VALUES ($1, 'pro', '2020-W01', 1, 2700, now(), now(), 500, 6, 600)`, [hack4Id]);
await db.query(
  "INSERT INTO xp_events (user_id, event_key, xp) VALUES ($1, 'hackathon:pro:2020-W01', 100)", [hack4Id]);
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 45 } }, cookieH4);
const checkingStart = await res.json();
check("pro start payload code/SQL editors blank",
  checkingStart.challenges.filter((c: any) => c.kind === "code" || c.kind === "sql")
    .every((c: any) => c.starter === ""));
res = await req("/api/admin/hackathon/reset", { body: { email: "hack4@example.com", mode: "pro" } }, cookieAdmin);
const resetChecking = await res.json();
check("admin resets in-progress checking attempt (no XP to reverse)",
  res.status === 200 && resetChecking.wasSubmitted === false && resetChecking.xpReversed === 0,
  JSON.stringify(resetChecking));
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 45 } }, cookieH4);
const freshStart = await res.json();
check("after reset, fresh scored start allowed",
  freshStart.scored === true && freshStart.attemptId !== checkingStart.attemptId);
check("reset leaves other weeks untouched",
  (await db.query("SELECT count(*)::int AS n FROM hackathon_attempts WHERE user_id = $1 AND week_key = '2020-W01'", [hack4Id])).rows[0].n === 1 &&
  (await db.query("SELECT count(*)::int AS n FROM xp_events WHERE user_id = $1 AND event_key = 'hackathon:pro:2020-W01'", [hack4Id])).rows[0].n === 1);

// Submitted attempt reset: leaderboard entry cleared, XP reversed once,
// other mode (Weekly) and other users untouched.
const xpBeforeReset = (await (await req("/api/me", {}, cookieH1)).json()).xp;
res = await req("/api/admin/hackathon/reset", { body: { email: "hack1@example.com", mode: "pro" } }, cookieAdmin);
const resetSubmitted = await res.json();
check("admin resets submitted attempt, XP reversed",
  res.status === 200 && resetSubmitted.wasSubmitted === true && resetSubmitted.score === 990 &&
  resetSubmitted.xpReversed === 200, JSON.stringify(resetSubmitted));
const meAfterReset = await (await req("/api/me", {}, cookieH1)).json();
check("XP total drops by reversed amount, weekly attempt untouched",
  meAfterReset.xp === xpBeforeReset - 200 &&
  meAfterReset.hackathon.proDoneThisWeek === false &&
  meAfterReset.hackathon.weeklyDoneThisWeek === true,
  JSON.stringify({ xpBeforeReset, xp: meAfterReset.xp, hackathon: meAfterReset.hackathon }));
res = await req("/api/hackathon/leaderboard?mode=pro", {}, cookieH1);
const lbProAfterReset = await res.json();
check("reset clears pro leaderboard entry",
  lbProAfterReset.week.own === null &&
  !lbProAfterReset.week.top.some((r: any) => r.name === "Hack One"));
res = await req("/api/hackathon/leaderboard?mode=weekly", {}, cookieH2);
check("reset leaves other users/modes on leaderboard",
  (await res.json()).week.top.some((r: any) => r.name === "Hack Two"));
res = await req("/api/admin/hackathon/reset", { body: { email: "hack1@example.com", mode: "pro" } }, cookieAdmin);
check("second reset is 404, XP not reversed twice",
  res.status === 404 &&
  (await (await req("/api/me", {}, cookieH1)).json()).xp === xpBeforeReset - 200);
res = await req("/api/hackathon/start", { body: { mode: "pro", durationMin: 45 } }, cookieH1);
check("after submitted reset, fresh scored pro start allowed",
  (await res.json()).scored === true);

check("client hackathon UI: menu, route, rules, timer, practice label",
  clientJs.includes("🏆 Hackathons") && clientJs.includes('"/hackathon"') &&
  clientJs.includes('parts[0] === "hackathon"') && clientJs.includes("hackathonView") &&
  clientJs.includes("One scored try every week") &&
  clientJs.includes("Auto-submit when time finishes") &&
  clientJs.includes("Practice Try — not scored") &&
  clientJs.includes("/api/hackathon/start") && clientJs.includes("/api/hackathon/leaderboard") &&
  clientJs.includes("First Hackathon") && clientJs.includes("Pro Hacker"));
check("client pro editor blank from-scratch + admin reset UI",
  clientJs.includes("Write your program from scratch") &&
  clientJs.includes("Write your program from scratch here...") &&
  clientJs.includes("Write your SQL from scratch here...") &&
  clientJs.includes("Reset Hackathon Attempt (admin only)") &&
  clientJs.includes("hackResetOwn-pro") &&
  clientJs.includes("/api/admin/hackathon/reset"));

// --- 2026-12-28 bug-hunt fixes ---
// Recovery-code regeneration needs password
res = await req("/api/auth/recovery/regenerate", { body: {} }, cookieC);
check("recovery regenerate without password rejected", res.status === 401, `got ${res.status}`);
res = await req("/api/auth/recovery/regenerate", { body: { password: "wrong-password" } }, cookieC);
check("recovery regenerate wrong password rejected", res.status === 401, `got ${res.status}`);
res = await req("/api/auth/recovery/regenerate", { body: { password: "password456" } }, cookieC);
check("recovery regenerate with password works", res.status === 200 && !!(await res.json()).recoveryCode);
// Mock subject mode honest count (8, not 20) + wrong answers fail, no pass XP
res = await req("/api/mock/start", { body: { subjectId: "dbms" } }, cookieC);
const mockSubj = await res.json();
check("mock subject mode issues 8 questions", mockSubj.questions.length === 8 && mockSubj.total === 8);
const xpBeforeWrongMock = (await (await req("/api/me", {}, cookieC)).json()).xp;
res = await req("/api/mock/submit", { body: { attemptId: mockSubj.attemptId,
  items: mockSubj.questions.map((q:any)=>({ choice: (SUBJECTS.find((x:any)=>x.id===q.subjectId).quiz[q.qIndex].answer + 1) % 4 })) } }, cookieC);
const wrongMock = await res.json();
check("mock all-wrong fails 80% rule, no XP", wrongMock.score === 0 && wrongMock.passed === false && wrongMock.xp === xpBeforeWrongMock);
// Daily 0-correct gives no XP (fresh user)
res = await req("/api/auth/register", { body: { name: "Daily Zero", email: "dailyzero@example.com", password: "password123" },
  headers: { "x-forwarded-for": "203.0.113.50" } });
const cookieDZ = cookieOf(res);
res = await req("/api/daily/start", { body: {} }, cookieDZ);
const dzStart = await res.json();
res = await req("/api/daily", { body: { attemptId: dzStart.attemptId,
  answers: dzStart.questions.map((q:any)=>({ choice: (SUBJECTS.find((x:any)=>x.id===q.subjectId).quiz[q.qIndex].answer + 1) % 4 })) } }, cookieDZ);
const dz = await res.json();
check("daily 0-correct: scored, no XP", dz.correct === 0 && dz.xp === 0, JSON.stringify({ correct: dz.correct, xp: dz.xp }));
// Registration rate limit per IP (10/hour) with a fresh IP
let rateStatus = 0;
for (let i = 0; i < 11; i++) {
  res = await req("/api/auth/register", { body: { name: `Spam ${i}`, email: `spam${i}@example.com`, password: "password123" },
    headers: { "x-forwarded-for": "203.0.113.99" } });
  rateStatus = res.status;
}
check("registration rate limit: 11th signup from same IP in an hour is 429", rateStatus === 429, `got ${rateStatus}`);
// Size caps
res = await req("/api/auth/register", { body: { name: "x".repeat(81), email: "longname@example.com", password: "password123" },
  headers: { "x-forwarded-for": "203.0.113.51" } });
check("register name over 80 chars rejected", res.status === 400, `got ${res.status}`);
res = await req("/api/code/check", { body: { challengeId: "ds-stack", code: "x".repeat(20001) } }, cookieC);
check("code submission over 20000 chars rejected", res.status === 400, `got ${res.status}`);
// Client: login-only content boot, notes auth message, tutor badge, honest counts
check("client loads public-meta logged-out, full content after login",
  clientJs.includes("/api/public-meta") && clientJs.includes("loadContent") &&
  !clientJs.includes('CONTENT = await api("/api/content");\n  await loadMe();'));
check("client notes download: auth error message, no 90s retry on 401",
  clientJs.includes("notes-login-required") && clientJs.includes("Please login again, then tap download"));
check("client tutor badge neutral before first answer",
  clientJs.includes("🤖 Tutor ready") && !clientJs.includes('class="pill">📚 Offline tutor</span>'));
check("client mock/pyq honest question counts",
  clientJs.includes("One subject: 8 questions") && clientJs.includes("One subject: 6 questions"));
check("client recovery regenerate asks password",
  clientJs.includes("regenPw") && clientJs.includes("Your password (to make a new recovery code)"));

// --- 2026-12-31 same-as-Cyber-Sec updates ---
const clientCss = await Bun.file(new URL("../client/styles.css", import.meta.url)).text();
const clientHtml = await Bun.file(new URL("../client/index.html", import.meta.url)).text();
check("clean URLs: no hash links, pathname routing, old hash converts",
  !clientJs.includes('href="#/') && !clientHtml.includes('href="#/') &&
  clientJs.includes("location.pathname") && clientJs.includes('location.hash.startsWith("#/")') &&
  clientJs.includes("history.pushState") && clientJs.includes("popstate"));
check("difficulty network signal bars present",
  clientJs.includes("difficulty-signal") && clientJs.includes('difficultySignal("Beginner")') &&
  clientJs.includes('difficultySignal("Advanced")') && clientCss.includes(".difficulty-signal"));
check("glass bubble learning map with different glow + hover grow",
  clientJs.includes("learningMapHtml") && clientJs.includes("glass-bubble") &&
  clientJs.includes("GLOW_COLORS") && clientCss.includes(".map-node:hover .glass-bubble") &&
  clientCss.includes("scale(1.22)"));
check("simplified grouped hamburger menu",
  clientJs.includes("drawer-group") && clientJs.includes('group("Learn"') &&
  clientJs.includes('group("Practice"') && clientJs.includes('group("Compete"'));
check("certificate badge visuals",
  clientJs.includes("certBadge") && clientJs.includes("Hackathon certificate") && clientCss.includes(".cert-badge"));
check("footer clearance so tutor does not cover content",
  clientCss.includes("padding-bottom:96px"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
