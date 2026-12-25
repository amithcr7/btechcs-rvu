process.env.PBKDF2_ITERATIONS = "1000"; // fast hashing in tests only
import { connectTestDb, migrate } from "../server/src/db";
import { totpCode } from "../server/src/auth-security";
import { createApp, SUBJECTS } from "../server/src/app";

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
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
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

// Health + content API (answers stripped)
let res = await req("/healthz");
check("health ok", res.status === 200 && (await res.json()).ok === true);
res = await req("/api/content");
const content = await res.json();
check("content API subjects", content.subjects.length === 10);
check("new subjects present with note+5 modules+quiz+flashcards", ["engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>{const s=content.subjects.find((x:any)=>x.id===id);return s&&s.note&&s.modules.length===5&&s.quiz.length===8&&s.flashcards.length===8;}));
check("quiz answers not leaked", content.subjects.every((s: any) => s.quiz.every((q: any) => q.answer === undefined)));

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

// Daily challenge
res = await req("/api/daily", { body: { answers: [{ subjectId: "dbms", qIndex: 0, choice: SUBJECTS.find((s: any) => s.id === "dbms").quiz[0].answer }] } }, cookieA);
const daily = await res.json();
check("daily challenge scored", daily.correct === 1 && !!daily.dailyDone);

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
res = await req("/api/content");
const c2 = await res.json();
check("12 videos, 2 per main subject (new subjects: none unverified)", c2.videos.length===12 && SUBJECTS.slice(0,6).every((s:any)=>c2.videos.filter((v:any)=>v.subjectId===s.id).length===2));
check("video ids valid format", c2.videos.every((v:any)=>/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)));
const clientJs = await Bun.file(new URL("../client/app.js", import.meta.url)).text();
check("videos play in-page via nocookie embed, no YouTube navigation", clientJs.includes("youtube-nocookie.com/embed/") && clientJs.includes("video-facade") && !clientJs.includes("youtube.com/watch"));
check("formulas present", c2.formulas.length>=12);
check("coding 12 challenges, checks not leaked", c2.coding.length===12 && c2.coding.every((c:any)=>c.checks===undefined));
res = await req("/api/notes.pdf");
const pdfText = await res.text();
check("notes pdf generated", res.status===200 && pdfText.startsWith("%PDF") && pdfText.includes("Formula"));
check("notes pdf standard format: cover+contents+all subjects+sections",
  pdfText.includes("Simple-English Study Notes") && pdfText.includes("Contents") &&
  pdfText.includes("How to Use These Notes") && pdfText.includes("Practice questions") &&
  pdfText.includes("Exam tips") && pdfText.includes("must-remember box") &&
  SUBJECTS.every((s:any)=>pdfText.includes(s.name)) &&
  (pdfText.match(/\/Type \/Page[^s]/g)||[]).length >= 80,
  `pages=${(pdfText.match(/\/Type \/Page[^s]/g)||[]).length}`);
check("notes pdf A4 + page numbers footer", pdfText.includes("/MediaBox [0 0 595 842]") && pdfText.includes("Page 2 of"));
const cookieC = cookieOf(await req("/api/auth/login",{body:{email:"two@example.com",password:"password456"}}));
res = await req("/api/tutor",{body:{question:"What is eigenvalue?"}},cookieC);
const tut = await res.json();
check("tutor offline answer", res.status===200 && tut.mode==="offline" && tut.answer.includes("det(A"), JSON.stringify(tut));
res = await req("/api/tutor",{body:{question:"stack vs queue"}},cookieC);
check("tutor stack answer", (await res.json()).answer.includes("LIFO"));
res = await req("/api/mock/start",{body:{}},cookieC);
const mockStart = await res.json();
check("mock 20 fresh questions no answers", mockStart.questions.length===20 && mockStart.questions.every((q:any)=>q.answer===undefined));
const mockItems = mockStart.questions.map((q:any)=>({subjectId:q.subjectId,qIndex:q.qIndex,choice:SUBJECTS.find((s:any)=>s.id===q.subjectId).quiz[q.qIndex].answer}));
res = await req("/api/mock/submit",{body:{subjectId:"all",items:mockItems}},cookieC);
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


check("pyq links real archive urls", Array.isArray(c2.pyqLinks) && c2.pyqLinks.length>=10 && c2.pyqLinks.every((p:any)=>p.url.startsWith("https://mnemos-zero.kiseki-kiroku.workers.dev/paper/")));
res = await req("/api/pyq/start",{body:{subjectId:"linear-algebra"}},cookieC);
const pyqStart = await res.json();
check("pyq practice subject questions no answers", pyqStart.questions.length===6 && pyqStart.questions.every((q:any)=>q.answer===undefined && q.subjectId==="linear-algebra"));
const { PYQ_PRACTICE } = await import("../server/src/features");
const pyqItems = pyqStart.questions.map((q:any)=>({qIndex:q.qIndex,choice:PYQ_PRACTICE[q.qIndex].answer}));
res = await req("/api/pyq/submit",{body:{subjectId:"linear-algebra",items:pyqItems}},cookieC);
const pyqRes = await res.json();
check("pyq practice 100% pass 80 rule + explanations", pyqRes.percent===100 && pyqRes.passed===true && pyqRes.results.every((r:any)=>r.explain));

// Labs from shared syllabus PDF
check("labs total 40 required only (DS 9 + DBMS 11 + OS 11 + Digital 9)", Array.isArray(c2.labs) && c2.labs.length===40, `got ${c2.labs?.length}`);
const labCounts=Object.fromEntries(SUBJECTS.map((s:any)=>[s.id,c2.labs.filter((l:any)=>l.subjectId===s.id).length]));
check("lab counts per subject",
  labCounts["data-structures"]===9&&labCounts["dbms"]===11&&labCounts["operating-systems"]===11&&labCounts["digital-circuits"]===9&&["linear-algebra","entrepreneurial-mindset","engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>labCounts[id]===0),
  JSON.stringify(labCounts));
check("non-lab subjects keep lessons/quiz/references, labs hidden in content", ["linear-algebra","entrepreneurial-mindset","engineering-explorations","exploring-science","constitution-ethics","yoga-wellbeing"].every(id=>{const x=c2.subjects.find((y:any)=>y.id===id);return x&&x.modules.length===5&&x.quiz.length===8&&x.flashcards.length===8&&(!x.labs||x.labs.length===0)&&c2.references[id];})&&clientJs.includes("labSubjects")&&clientJs.includes("Required lab subjects only"));
check("every lab aim steps expected viva", c2.labs.every((l:any)=>l.title&&l.aim&&l.steps.length>=3&&l.expected&&l.viva.length>=2));
check("client labs page/menu/home", clientJs.includes("labsView")&&clientJs.includes("#/labs")&&clientJs.includes("Labs & Practicals"));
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

// In-lab terminal (pattern-checked, pass = complete + XP)
check("every lab has terminal task/hint/starter/expected, checks not leaked",
  c2.labs.every((l:any)=>l.terminal&&l.terminal.task&&l.terminal.hint&&l.terminal.starter!==undefined&&l.terminal.expected&&l.terminal.checks===undefined));
check("client lab terminal UI", clientJs.includes("labDetailView")&&clientJs.includes("@btech-lab")&&clientJs.includes("Run / Check")&&clientJs.includes("/api/labs/check"));
check("every lab full program algorithm sample explanation", c2.labs.every((l:any)=>l.program&&l.program.split("\n").length>=18&&l.algorithm.length>=4&&l.sampleInput&&l.sampleOutput&&l.explanation.length>=3&&l.terminal.starter===l.program),
  JSON.stringify(c2.labs.filter((l:any)=>!l.program||l.program.split("\n").length<18).map((l:any)=>l.id)));
check("DS stack full C program like example", (()=>{const st=c2.labs.find((l:any)=>l.id==="data-structures:3");return st.program.includes("#include <stdio.h>")&&st.program.includes("#define MAX")&&/overflow/i.test(st.program)&&/underflow/i.test(st.program);})());
check("leetcode split screen left question right compiler", clientJs.includes("lab-split")&&clientJs.includes("lab-left")&&clientJs.includes("lab-right")&&clientJs.includes("Output Console")&&clientJs.includes("#/lab/"));
check("references legal links 54 books", (()=>{const all=Object.values(c2.references).flatMap((r:any)=>[...r.textBooks,...r.referenceBooks]);const linked=all.filter((b:any)=>b.link);return all.length===54&&linked.length===51&&all.filter((b:any)=>b.linkType==="Free PDF").length===2&&linked.every((b:any)=>/^https?:\/\//.test(b.link)&&["Free PDF","Publisher","Library"].includes(b.linkType))&&!linked.some((b:any)=>/pdfdrive|oceanofpdf|z-lib|scribd|dokumen/i.test(b.link))&&clientJs.includes("Search in college library")&&clientJs.includes("Free PDF");})());
check("references all subjects from syllabus PDF", c2.references&&SUBJECTS.every((x:any)=>c2.references[x.id]&&Array.isArray(c2.references[x.id].textBooks)&&Array.isArray(c2.references[x.id].referenceBooks))&&clientJs.includes("referencesView")&&clientJs.includes("Textbook References")&&clientJs.includes("Not listed in syllabus PDF"));
check("notes pdf includes 40 required lab programs + references appendix, no other labs", pdfText.includes("Appendix: Lab Programs")&&pdfText.includes("40 full lab programs")&&pdfText.includes("Full Program")&&pdfText.includes("Textbook References")&&pdfText.includes("Sample Output")&&!pdfText.includes("95 full lab programs"));
const xpLabBefore=(await (await req("/api/me",{},cookieC)).json()).xp;
res=await req("/api/labs/check",{body:{labId:"data-structures:1",code:"def factorial(n):\n if n<=1: return 1\n return n*factorial(n-1)\nprint(factorial(5))"}},cookieC);
const labCheck=await res.json();
check("DS lab terminal pass marks complete +30 XP", labCheck.passed===true&&labCheck.labsDone.includes("data-structures:1")&&labCheck.xp===xpLabBefore+30, JSON.stringify(labCheck.checks));
res=await req("/api/labs/check",{body:{labId:"data-structures:1",code:"def factorial(n):\n if n<=1: return 1\n return n*factorial(n-1)\nprint(factorial(5))"}},cookieC);
check("lab terminal XP only once", (await res.json()).xp===xpLabBefore+30);
res=await req("/api/labs/check",{body:{labId:"dbms:7",code:"SELECT s.name FROM students s JOIN courses c ON s.course_id=c.id; SELECT * FROM students s LEFT JOIN courses c ON s.course_id=c.id;"}},cookieC);
check("DBMS join lab terminal pass", (await res.json()).passed===true);
res=await req("/api/labs/check",{body:{labId:"operating-systems:4",code:"#include <unistd.h>\nint main(){ pid_t pid=fork(); if(pid==0){printf(\"child %d\",getpid());} else {wait(NULL); printf(\"parent %d\",getpid());} }"}},cookieC);
check("OS fork lab terminal pass", (await res.json()).passed===true);
res=await req("/api/labs/check",{body:{labId:"digital-circuits:1",code:"00 -> 0\n01 -> 1\n10 -> 1\n11 -> 0\nConclusion: output matches truth table"}},cookieC);
check("generic digital lab terminal pass", (await res.json()).passed===true);
res=await req("/api/labs/check",{body:{labId:"data-structures:3",code:"hello world"}},cookieC);
const labBad=await res.json();
check("bad lab code rejected, not completed", labBad.passed===false&&!labBad.labsDone.includes("data-structures:3")&&labBad.checks.some((x:any)=>!x.ok));
const stackLab=c2.labs.find((l:any)=>l.id==="data-structures:3");
res=await req("/api/labs/check",{body:{labId:"data-structures:3",code:stackLab.program}},cookieC);
check("unchanged full program does not pass (must change sample values)", (await res.json()).passed===false);
res=await req("/api/labs/check",{body:{labId:"data-structures:3",code:stackLab.program+"\n// my values: push 11\n// my values: push 22"}},cookieC);
check("full program with own lines passes", (await res.json()).passed===true);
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
res=await req("/api/auth/register",{body:{name:"Amith Admin",email:"amithp1529@gmail.com",password:"adminpassword123",paceHours:3}});
const cookieAdmin=cookieOf(res);
const adminReg=await res.json();
check("admin register flagged isAdmin", res.status===201&&adminReg.user.isAdmin===true, JSON.stringify(adminReg.user));
res=await req("/api/admin/users",{},cookieAdmin);
const adminData=await res.json();
check("admin users list totals + fields", res.status===200&&adminData.totalUsers>=3&&adminData.users.every((u:any)=>u.name&&u.email&&u.joinedAt&&u.lastActivityAt&&typeof u.xp==="number"&&typeof u.lessonsDone==="number"&&typeof u.labsDone==="number"&&typeof u.streak==="number"), JSON.stringify(adminData).slice(0,300));
check("admin list progress counts for user two", (()=>{const u=adminData.users.find((x:any)=>x.email==="two@example.com");return u&&u.xp>0&&u.labsDone>=2&&u.streak>=1;})());
check("admin API never leaks password/recovery hashes", !JSON.stringify(adminData).includes("password")&&!JSON.stringify(adminData).includes("recovery")&&!JSON.stringify(adminData).includes("pbkdf2"));
res=await req("/api/admin/users.csv",{},cookieAdmin);
const adminCsv=await res.text();
check("admin CSV export", res.status===200&&adminCsv.startsWith("Name,Email,Joined,Last Activity,XP,Lessons Done,Labs Done,Streak")&&adminCsv.includes("two@example.com")&&!adminCsv.includes("pbkdf2"));
check("client admin page hidden unless isAdmin + search/sort/csv", clientJs.includes("adminView")&&clientJs.includes("ME?.user?.isAdmin")&&clientJs.includes("#/admin")&&clientJs.includes("adminSearch")&&clientJs.includes("data-sort")&&clientJs.includes("Export CSV"));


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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
