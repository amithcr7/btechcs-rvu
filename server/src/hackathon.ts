// Hackathons: Weekly (20 hard MCQs, 30 min) + Pro (12 practical challenges,
// 45 min / 2 hrs / 4 hrs). One scored attempt per user per mode per week
// (ISO week in Asia/Kolkata, resets Monday 00:00 IST); practice retries after
// that do not change score, XP or leaderboard. Answers/expected values stay
// server-side until final submit. Student code is never executed: code/SQL
// challenges are checked by steps + values (same honest pattern as labs and
// Coding Practice), numeric answers by value with tolerance.

import { PYQ_PRACTICE } from "./features";
import { stripComments, simulateContainer } from "./code-check";

export const WEEKLY_QUESTIONS = 20;
export const WEEKLY_DURATION_SEC = 30 * 60;
export const PRO_DURATIONS_MIN = [45, 120, 240];
export const HINT_COST = 10;
export const PRO_CHECK_LIMIT = 5;
export const DEADLINE_GRACE_SEC = 60;

// ---------------------------------------------------------------------------
// Week key: ISO week of the Asia/Kolkata calendar date (IST = UTC+5:30, no
// daylight saving), so the hackathon resets Monday 00:00 IST for everyone.
// ---------------------------------------------------------------------------
export function istWeekKey(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + (5 * 60 + 30) * 60_000);
  // ISO week algorithm on the IST calendar date (treated as UTC date math).
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  const dayNum = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - dayNum + 3); // Thursday of this week
  const isoYear = d.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4));
  const fDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - fDayNum + 3);
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 24 * 3600_000));
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

// Deterministic seeded shuffle: same week key => same set/order for all users.
function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface WeeklyQuestion {
  key: string; subjectId: string; subjectName: string; source: string;
  q: string; options: string[]; answer: number; explain: string;
}

// 20 questions: exactly 2 per subject, drawn from the hard subject-quiz pool
// (80) + hard PYQ-style pool (60), seeded by week so everyone gets the same set.
export function weeklyQuestions(subjects: any[], weekKey: string): WeeklyQuestion[] {
  const rand = mulberry32(seedFrom("btech-hackathon:" + weekKey));
  const picks: WeeklyQuestion[] = [];
  for (const s of subjects) {
    const pool: WeeklyQuestion[] = [
      ...s.quiz.map((q: any, i: number) => ({
        key: `quiz:${s.id}:${i}`, subjectId: s.id, subjectName: s.name,
        source: "Hard Quiz", q: q.q, options: q.options, answer: q.answer, explain: q.explain,
      })),
      ...PYQ_PRACTICE.map((q: any, i: number) => ({ q, i }))
        .filter(({ q }: any) => q.subjectId === s.id)
        .map(({ q, i }: any) => ({
          key: `pyq:${i}`, subjectId: s.id, subjectName: s.name,
          source: "PYQ-style", q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        })),
    ];
    picks.push(...shuffled(pool, rand).slice(0, WEEKLY_QUESTIONS / subjects.length));
  }
  return shuffled(picks, rand);
}

// Score /1000: 40 points per correct answer (max 800) + speed bonus up to 200
// for time remaining, only when at least half the answers are correct (so
// fast guessing cannot farm points). Time-up submits get no speed bonus.
export function scoreWeekly(correct: number, elapsedSec: number, timeUp = false) {
  const answerPoints = correct * 40;
  const speedBonus = !timeUp && correct >= WEEKLY_QUESTIONS / 2
    ? Math.round(200 * Math.max(0, 1 - elapsedSec / WEEKLY_DURATION_SEC))
    : 0;
  return { answerPoints, speedBonus, score: Math.min(1000, answerPoints + speedBonus) };
}

export function xpForHackathonScore(score: number): number {
  if (score >= 800) return 200;
  if (score >= 600) return 150;
  if (score >= 400) return 100;
  return 50; // completing the scored attempt
}

// ---------------------------------------------------------------------------
// Pro Hackathon: 12 practical challenges, points sum to 1000.
// kind: code | sql | numeric | text | mcq. answer/explain/expected are
// server-only and stripped from the client payload before submit.
// ---------------------------------------------------------------------------
export interface ProChallenge {
  id: string; subjectId: string; subjectName: string; title: string;
  points: number; kind: "code" | "sql" | "numeric" | "text" | "mcq";
  task: string; starter?: string; options?: string[]; hint: string;
  answer?: number; explain: string; expected: string;
}

export const PRO_CHALLENGES: ProChallenge[] = [
  {
    id: "pro-ds-stack", subjectId: "data-structures", subjectName: "Data Structures",
    title: "Stack of plates", points: 100, kind: "code",
    task: "Write your program from scratch. Create a stack, push 15, push 25, push 35. Then pop two items and print the second popped item. Any language style is ok (Python/C/Java words). Editor is blank on purpose.",
    starter: "",
    hint: "Stack is LIFO. Push order 15, 25, 35 means 35 is on top. First pop removes 35, second pop removes the next top item.",
    explain: "Push 15, 25, 35. Top is 35. Pop removes 35, next pop removes 25, so printed output is 25.",
    expected: "25",
  },
  {
    id: "pro-ds-queue", subjectId: "data-structures", subjectName: "Data Structures",
    title: "Token queue", points: 90, kind: "code",
    task: "Write your program from scratch. Create a queue, enqueue 11, enqueue 22, enqueue 33. Then dequeue two items and print the second dequeued item. Any language style is ok. Editor is blank on purpose.",
    starter: "",
    hint: "Queue is FIFO, like a token line. First dequeue removes the front item 11, second dequeue removes the next front item.",
    explain: "Enqueue 11, 22, 33. Front is 11. Dequeue removes 11, next dequeue removes 22, so printed output is 22.",
    expected: "22",
  },
  {
    id: "pro-sql-select", subjectId: "dbms", subjectName: "Database Management Systems",
    title: "Top students list", points: 90, kind: "sql",
    task: "Table students(id, name, marks, course_id). Write your SQL from scratch: select name and marks of students with marks 75 or more, highest marks first. Editor is blank on purpose.",
    starter: "",
    hint: "75 or more means marks >= 75 (not > 75). Highest first means ORDER BY marks DESC.",
    explain: "SELECT name, marks FROM students WHERE marks >= 75 ORDER BY marks DESC; — >= includes 75, DESC puts highest marks first.",
    expected: "Students with marks >= 75, highest first",
  },
  {
    id: "pro-sql-insert", subjectId: "dbms", subjectName: "Database Management Systems",
    title: "Add a course", points: 90, kind: "sql",
    task: "Table courses(id, title, credits). Write your SQL from scratch: insert one row with id 101, title 'DBMS', credits 4. Editor is blank on purpose.",
    starter: "",
    hint: "Values must be in column order: id, title, credits. Text goes in single quotes: 'DBMS'.",
    explain: "INSERT INTO courses VALUES (101, 'DBMS', 4); — number, quoted text, number, in table column order.",
    expected: "1 row inserted: (101, 'DBMS', 4)",
  },
  {
    id: "pro-os-rr", subjectId: "operating-systems", subjectName: "Operating Systems",
    title: "Round Robin waiting time", points: 80, kind: "numeric",
    task: "Round Robin, time quantum = 2. All processes arrive at time 0. Burst times: P1 = 5, P2 = 3, P3 = 4. Queue order at start: P1, P2, P3. What is the average waiting time? Write only the number (example: 4.5).",
    hint: "Draw the timeline: P1 0-2, P2 2-4, P3 4-6, P1 6-8, then P2 finishes, P3 finishes, P1 finishes last. Waiting = completion - burst.",
    explain: "Timeline: P1 0-2, P2 2-4, P3 4-6, P1 6-8, P2 8-9 (done), P3 9-11 (done), P1 11-12 (done). Waiting: P1 = 12-5 = 7, P2 = 9-3 = 6, P3 = 11-4 = 7. Average = 20/3 = 6.67.",
    expected: "6.67",
  },
  {
    id: "pro-os-lru", subjectId: "operating-systems", subjectName: "Operating Systems",
    title: "LRU page faults", points: 80, kind: "numeric",
    task: "Page replacement: LRU, 3 frames, frames start empty. Reference string: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5. How many page faults? Write only the number.",
    hint: "LRU removes the page not used for the longest time. Hits (page already in frame) also update recency — 1 and 2 hits in the middle save them, 5 becomes oldest.",
    explain: "Faults on 1, 2, 3, 4 (evict 1), 1 (evict 2), 2 (evict 3), 5 (evict 4), then hits on 1, 2, faults on 3 (evict 5), 4 (evict 1), 5 (evict 2). Total = 10 page faults.",
    expected: "10",
  },
  {
    id: "pro-digital-kmap", subjectId: "digital-circuits", subjectName: "Digital Circuits and Systems",
    title: "K-map simplification", points: 70, kind: "text",
    task: "Simplify with K-map: F(A,B,C) = sum of minterms (0, 1, 2, 5, 6, 7). Write the minimal sum-of-products expression. Use ' for NOT, example format: A'B + BC. No spaces needed.",
    hint: "No group of 4 exists, only pairs. Cover all six 1s with three pairs. One cover uses pairs (0,1), (2,6), (5,7).",
    explain: "Pairs: (0,1)=A'B', (2,6)=BC', (5,7)=AC, so F = A'B' + BC' + AC. The other minimal cover A'C' + B'C + AB is also accepted.",
    expected: "A'B' + BC' + AC",
  },
  {
    id: "pro-digital-8051", subjectId: "digital-circuits", subjectName: "Digital Circuits and Systems",
    title: "8051 accumulator value", points: 70, kind: "numeric",
    task: "8051 program: MOV A, #0F0H then ANL A, #3CH then ORL A, #05H. What is the final value in accumulator A, in decimal? Write only the number.",
    hint: "ANL is bitwise AND: F0H AND 3CH keeps only common 1 bits. Then ORL is bitwise OR with 05H. Convert final hex to decimal.",
    explain: "F0H = 11110000, 3CH = 00111100, AND = 00110000 = 30H. OR with 05H = 00110101 = 35H = 53 in decimal.",
    expected: "53",
  },
  {
    id: "pro-la-inverse", subjectId: "linear-algebra", subjectName: "Linear Algebra",
    title: "Matrix inverse entry", points: 80, kind: "numeric",
    task: "A = [[2, 3], [1, 4]]. Find the top-left entry (row 1, column 1) of A inverse. Write only the number (decimal is ok, example: 0.5).",
    hint: "For [[a,b],[c,d]], inverse = 1/(ad-bc) x [[d,-b],[-c,a]]. First find determinant ad-bc.",
    explain: "det = 2x4 - 3x1 = 5. Inverse = (1/5)[[4,-3],[-1,2]]. Top-left entry = 4/5 = 0.8.",
    expected: "0.8",
  },
  {
    id: "pro-debug-binary", subjectId: "data-structures", subjectName: "Data Structures",
    title: "Debug: binary search loop", points: 90, kind: "mcq",
    task: "Student binary search code: while low <= high: mid = (low+high)/2; if arr[mid] < target: low = mid; else if arr[mid] > target: high = mid; else return mid. For some targets the loop never ends. What is the correct fix?",
    options: [
      "low = mid + 1 and high = mid - 1 (mid is already checked, remove it from search range)",
      "Change while to for loop, same low/high updates",
      "Sort the array again inside the loop",
      "Use mid = low + high (remove division)",
    ],
    answer: 0,
    hint: "When low == high == mid and arr[mid] < target, low = mid changes nothing. Same mid repeats forever.",
    explain: "mid is already compared, so it must leave the range: low = mid + 1 or high = mid - 1. With low = mid, range can stay same forever: infinite loop.",
    expected: "low = mid + 1 and high = mid - 1",
  },
  {
    id: "pro-scenario-dbms", subjectId: "dbms", subjectName: "Database Management Systems",
    title: "Scenario: lost bank update", points: 80, kind: "mcq",
    task: "Bank balance is Rs 1000. Transaction T1 reads 1000 and adds 500. At the same time T2 reads 1000 and adds 500. Both write 1500. Final balance is 1500, but correct is 2000. What is this problem and best fix?",
    options: [
      "Dirty read; fix by reading faster",
      "Deadlock; fix by restarting the database",
      "Lost update; fix with locking / serializable isolation so one transaction waits",
      "No problem; 1500 is correct because both added same amount",
    ],
    answer: 2,
    hint: "Both transactions read the old value before either writes. One update overwrites the other.",
    explain: "This is lost update: T2 overwrites T1's change because both started from 1000. Locking or serializable isolation makes T2 wait, then read 1500 and write 2000.",
    expected: "Lost update; locking / serializable isolation",
  },
  {
    id: "pro-scenario-os", subjectId: "operating-systems", subjectName: "Operating Systems",
    title: "Scenario: printer + scanner deadlock", points: 80, kind: "mcq",
    task: "Process P1 holds the printer and waits for the scanner. Process P2 holds the scanner and waits for the printer. Both wait forever. Which prevention rule stops this?",
    options: [
      "Give both processes more CPU time",
      "All processes must request resources in one fixed global order (example: printer first, then scanner)",
      "Kill the printer driver",
      "Increase time quantum",
    ],
    answer: 1,
    hint: "Deadlock needs circular wait. Break the circle by making everyone ask in the same order.",
    explain: "Fixed resource ordering removes circular wait: if everyone requests printer before scanner, P2 cannot hold scanner while waiting for printer in the opposite order. More CPU time does not release held resources.",
    expected: "Request resources in one fixed global order",
  },
];

export function publicProChallenges() {
  return PRO_CHALLENGES.map(({ answer, explain, expected, hint, ...rest }) => rest);
}

export interface ProCheckResult {
  passed: boolean | null; // null for MCQ: result only after final submit
  checks: { label: string; ok: boolean }[];
  output: string;
}

const lower = (s: string) => s.toLowerCase();
const has = (text: string, re: RegExp) => re.test(text);

// Pro code editor starts blank: students write the full program from scratch,
// with their own variable names. The simulator already accepts any container
// name and Python/Java style calls; this normalizes C array style
// (plates[++top] = 15; removed = plates[top--]; / line[front++];) into the
// same push/pop operations so a correct from-scratch C program also passes.
// Values and order are still simulated exactly — wrong values still fail.
function normalizeArrayStyle(code: string, kind: "stack" | "queue"): string {
  // Container name used for array-style pushes, for standalone top--/front++.
  const pushMatch = code.match(/([a-zA-Z_]\w*)\s*\[\s*(?:\+\+|--)?\s*[a-zA-Z_]\w*\s*(?:\+\+|--)?\s*\]\s*=/);
  const container = pushMatch ? pushMatch[1] : kind;
  let out = code;
  if (kind === "stack") {
    // removed = plates[top]; top--;  ->  removed = plates.pop();
    out = out.replace(/([a-zA-Z_]\w*)\s*=\s*([a-zA-Z_]\w*)\s*\[\s*[a-zA-Z_]\w*\s*\]\s*;\s*(?:[a-zA-Z_]\w*\s*--|--\s*[a-zA-Z_]\w*)\s*;/g,
      "$1 = $2.pop();");
    // plates[top--] / plates[--top]  ->  plates.pop()
    out = out.replace(/([a-zA-Z_]\w*)\s*\[\s*(?:[a-zA-Z_]\w*\s*--|\--\s*[a-zA-Z_]\w*)\s*\]/g, "$1.pop()");
    // standalone top--; / --top;  ->  container.pop();
    out = out.replace(/(^|[;\n{}])\s*(?:top\s*--|\--\s*top)\s*;/gi, `$1 ${container}.pop();`);
  } else {
    // served = line[front]; front++;  ->  served = line.popleft();
    // (only front/head/start increments dequeue; line[++rear] = x is a push)
    out = out.replace(/([a-zA-Z_]\w*)\s*=\s*([a-zA-Z_]\w*)\s*\[\s*(?:front|head|start)\s*\]\s*;\s*(?:(?:front|head|start)\s*\+\+|\+\+\s*(?:front|head|start))\s*;/gi,
      "$1 = $2.popleft();");
    // line[front++] / line[++front]  ->  line.popleft()
    out = out.replace(/([a-zA-Z_]\w*)\s*\[\s*(?:(?:front|head|start)\s*\+\+|\+\+\s*(?:front|head|start))\s*\]/gi, "$1.popleft()");
    // standalone front++; / head++;  ->  container.popleft();
    out = out.replace(/(^|[;\n{}])\s*(?:(?:front|head|start)\s*\+\+|\+\+\s*(?:front|head|start))\s*;/gi,
      `$1 ${container}.popleft();`);
  }
  return out;
}

function checkProCode(ch: ProChallenge, raw: string): ProCheckResult {
  // Protect C decrement (top--) from being read as an SQL-style -- comment.
  const protectedCode = String(raw || "").replace(/--/g, "\u0001\u0001");
  const stripped = stripComments(protectedCode, true).replace(/\u0001\u0001/g, "--");
  const kind0 = ch.id === "pro-ds-queue" ? "queue" : "stack";
  const code = normalizeArrayStyle(stripped, kind0);
  if (ch.id === "pro-ds-stack" || ch.id === "pro-ds-queue") {
    const kind = ch.id === "pro-ds-stack" ? "stack" : "queue";
    const wantPushes = kind === "stack" ? [15, 25, 35] : [11, 22, 33];
    const wantOutput = kind === "stack" ? 25 : 22;
    const pushWord = kind === "stack" ? "push" : "enqueue";
    const popWord = kind === "stack" ? "pop" : "dequeue";
    const sim = simulateContainer(code, kind);
    let stage = 0;
    for (const v of sim.pushes) if (v === wantPushes[stage]) stage++;
    const outputOk = sim.outputFromPop && sim.outputValue === wantOutput;
    const checks = [
      { label: `${pushWord} ${wantPushes.join(", then ")} in order`, ok: stage === wantPushes.length },
      { label: `${popWord} two items`, ok: sim.popCount >= 2 },
      { label: "print output", ok: sim.printCount > 0 },
      {
        label: outputOk
          ? `second ${popWord} item is printed (your code prints ${sim.output})`
          : `second ${popWord} item is printed (your code prints ${sim.output})`,
        ok: outputOk,
      },
    ];
    return { passed: checks.every((c) => c.ok), checks, output: sim.output };
  }
  return { passed: false, checks: [{ label: "challenge not found", ok: false }], output: "no output" };
}

function checkProSql(ch: ProChallenge, raw: string): ProCheckResult {
  const sql = lower(stripComments(raw)).replace(/\s+/g, " ");
  const selectList = (sql.match(/\bselect\b(.*?)\bfrom\b/) || [])[1] || "";
  let checks: { label: string; ok: boolean }[] = [];
  if (ch.id === "pro-sql-select") {
    checks = [
      { label: "SELECT name, marks", ok: /\bname\b/.test(selectList) && /\bmarks\b/.test(selectList) },
      { label: "FROM students", ok: has(sql, /\bfrom\s+students\b/) },
      { label: "WHERE marks >= 75 (75 included)", ok: has(sql, /\bwhere\b[^;]*\bmarks\s*>=\s*75\b/) },
      { label: "ORDER BY marks DESC (highest first)", ok: has(sql, /\border by\s+marks\s+desc\b/) },
    ];
  } else if (ch.id === "pro-sql-insert") {
    checks = [
      { label: "INSERT INTO courses", ok: has(sql, /\binsert into\s+courses\b/) },
      { label: "VALUES (101, 'DBMS', 4) in this order", ok: has(sql, /\bvalues\s*\(\s*101\s*,\s*(['"])dbms\1\s*,\s*4\s*\)/) },
    ];
  }
  const passed = checks.length > 0 && checks.every((c) => c.ok);
  return {
    passed, checks,
    output: passed ? "result matches task values" : "result does not match task values",
  };
}

const NUMERIC_ANSWERS: Record<string, { value: number; tolerance: number }> = {
  "pro-os-rr": { value: 20 / 3, tolerance: 0.05 },
  "pro-os-lru": { value: 10, tolerance: 0 },
  "pro-digital-8051": { value: 53, tolerance: 0 },
  "pro-la-inverse": { value: 0.8, tolerance: 0.01 },
};

function checkProNumeric(ch: ProChallenge, raw: string): ProCheckResult {
  const spec = NUMERIC_ANSWERS[ch.id];
  const text = String(raw || "").trim();
  const fraction = text.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  const value = fraction
    ? Number(fraction[1]) / Number(fraction[2])
    : Number(text.replace(/,/g, ""));
  const isNumber = text !== "" && Number.isFinite(value);
  const ok = !!spec && isNumber && Math.abs(value - spec.value) <= spec.tolerance;
  return {
    passed: ok,
    checks: [{
      label: !isNumber
        ? "write only a number (example: 6.67)"
        : ok ? "value is correct" : "value is not correct — check your calculation steps and try again",
      ok,
    }],
    output: isNumber ? String(value) : "no number given",
  };
}

// K-map: accept both minimal covers, any term order, spaces optional.
const KMAP_COVERS = [
  ["a'b'", "bc'", "ac"],
  ["a'c'", "b'c", "ab"],
];
function checkProText(ch: ProChallenge, raw: string): ProCheckResult {
  const normalized = lower(String(raw || ""))
    .replace(/\s+/g, "")
    .replace(/¬|!/g, "'")
    .replace(/^f(\(a,b,c\))?=/, "");
  const terms = normalized.split("+").filter(Boolean).sort();
  const ok = ch.id === "pro-digital-kmap" &&
    KMAP_COVERS.some((cover) => JSON.stringify([...cover].sort()) === JSON.stringify(terms));
  return {
    passed: ok,
    checks: [{
      label: ok
        ? "minimal expression is correct (3 product terms, all minterms covered)"
        : "not the minimal expression — check pair grouping: 3 pairs must cover minterms 0,1,2,5,6,7",
      ok,
    }],
    output: String(raw || "").trim() || "no answer given",
  };
}

export function checkProChallenge(ch: ProChallenge, answer: unknown): ProCheckResult {
  const text = typeof answer === "string" ? answer : "";
  switch (ch.kind) {
    case "code": return checkProCode(ch, text);
    case "sql": return checkProSql(ch, text);
    case "numeric": return checkProNumeric(ch, text);
    case "text": return checkProText(ch, text);
    case "mcq": {
      const choice = Number(answer);
      const valid = Number.isInteger(choice) && choice >= 0 && choice < (ch.options?.length || 0);
      // Correctness is revealed only after final submit, so options cannot
      // be brute-forced with the Check button.
      return {
        passed: null,
        checks: [{ label: valid ? "answer saved — result after final submit" : "choose one option", ok: valid }],
        output: valid ? `option ${"ABCD"[choice]} selected` : "no option selected",
      };
    }
  }
}

export function proAnswerCorrect(ch: ProChallenge, answer: unknown): boolean {
  if (ch.kind === "mcq") return Number(answer) === ch.answer;
  return checkProChallenge(ch, answer).passed === true;
}
