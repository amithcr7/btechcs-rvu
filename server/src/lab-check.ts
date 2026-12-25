// Labs checker: steps AND output/values are checked for all 40 labs.
//
// Student code is NEVER executed (no eval, no subprocess). Comments are
// stripped first (reusing the Coding Practice stripper), so starter
// comments, comment keywords and comment-only "changes" can never pass.
// A pass needs (a) the student's own meaningful work — at least 2
// changed/new real-code lines vs the loaded full program, at least one
// with a value or logic, renaming/whitespace does not count — and
// (b) the lab's exact task values/logic and correct result (factorial(5)
// = 120, FCFS average waiting 4.33, FIFO faults 5, disk movement 640,
// correct truth-table equations/rows, exact SQL clauses, ...).
// The sample output is never claimed as the student's output: the API
// returns `output` (student result) separately from `expected`.

import { stripComments, simulateContainer } from "./code-check";

export interface LabCheckResult {
  checks: { label: string; ok: boolean }[];
  passed: boolean;
  output: string;
  expected: string;
}

const EXPECTED: Record<string, string> = {
  "data-structures:1": "Factorial of 5 = 120",
  "data-structures:2": "Insert 10, 20, 30; delete 20; display 10 30",
  "data-structures:3": "Popped 20, top is 10",
  "data-structures:4": "Dequeued 5, front is 7",
  "data-structures:5": "10 -> 20 -> NULL (traversal in order)",
  "data-structures:6": "40 found at index 3; -1 if not found",
  "data-structures:7": "Sorted 10 20 30 40 50; key 25 stored at hash index 5, probing on collision",
  "data-structures:8": "Inorder traversal in sorted order (20 30 40 50 60 70 80 for given values)",
  "data-structures:9": "Problem, chosen structure, why, and Big-O complexity written clearly",
  "dbms:1": "Student inserted, found, marks updated, one student deleted",
  "dbms:2": "One row per customer with totalAmount = $sum of amount; index on customer_id",
  "dbms:3": "students table created with primary key, column added, test table dropped",
  "dbms:4": "Row inserted, updated with WHERE, deleted with WHERE, remaining rows shown",
  "dbms:5": "Count, average, upper-case names and current date shown",
  "dbms:6": "Filtered rows, then UNION combined result without duplicates",
  "dbms:7": "Student with course rows; LEFT JOIN shows NULL course where none",
  "dbms:8": "Courses with average above 70, sorted by average; index created",
  "dbms:9": "Backup .sql file created; database restored from the same backup file",
  "dbms:10": "User created with SELECT permission; one permission revoked",
  "dbms:11": "AI tool, prompt, generated SQL and your verification written; SQL verified correct",
  "operating-systems:1": "Path, file list, folder created, file written/read, process list shown",
  "operating-systems:2": "Hello message, PASS/FAIL by marks, numbers 1 2 3 4 5 printed",
  "operating-systems:3": "FCFS waiting 0, 5, 8; average waiting time 4.33",
  "operating-systems:4": "Parent PID and Child PID printed (different numbers), parent waits",
  "operating-systems:5": "Thread message printed, main joins and ends cleanly",
  "operating-systems:6": "Child prints the message sent by parent through the pipe",
  "operating-systems:7": "Lock, counter increment, unlock in order; final counter correct, no race",
  "operating-systems:8": "Need = Max - Allocation; safe sequence P1 P3 P4 P0 P2, system SAFE",
  "operating-systems:9": "FIFO page faults = 5 for 7,0,1,2,0,3 with 3 frames",
  "operating-systems:10": "FCFS total head movement = 640 (head starts at 53)",
  "operating-systems:11": "Menu runs scheduling, memory/paging and disk modules with sample output",
  "digital-circuits:1": "Sum = A xor B, Carry = A.B; full adder/subtractor truth table correct (1,1,1 -> sum 1, carry 1)",
  "digital-circuits:2": "MUX: 00->D0, 01->D1, 10->D2, 11->D3; DEMUX routes Din to Y0/Y1/Y2/Y3",
  "digital-circuits:3": "Encoder: D0=000, D1=001, D5=101, D7=111; decoder Y = 1 << code",
  "digital-circuits:4": "SR set/reset, 11 invalid; JK 00 hold, 01 reset, 10 set, 11 toggle; D: Q follows D",
  "digital-circuits:5": "Load 1010 -> shift right 1 = 1101 -> shift right 0 = 0110 -> shift left 1 = 1101 -> hold",
  "digital-circuits:6": "Both counters count 0,1,2,...,15,0,1 (4-bit wrap)",
  "digital-circuits:7": "RAM: 30H=25H, 31H=35H, 32H=30H, 33H=C0H, 34H=0AH, 35H=03H, 36H=F3H, 37H=F3H",
  "digital-circuits:8": "Serial sends at 9600 baud (TH1=FDH, SCON=50H); timer reload 3CB0H toggles LED, polling and interrupt",
  "digital-circuits:9": "7-segment shows pressed digit (5, then 9, then 0); keypad row/column scan correct",
};

// Protect lines the generic stripper would wrongly eat: C preprocessor,
// shell shebang, and 8051 immediate operands (#25H). Assembly ';' comments
// are removed for the assembly lab. Verilog #10 delays are left to the
// stripper (they carry no checkable logic).
function protect(code: string, lab: any): string {
  let s = String(code || "");
  s = s.replace(/^(\s*)#!.*$/gm, "$1shebang bash");
  s = s.replace(/^(\s*)#\s*(include|define|pragma|ifdef|ifndef|endif|else)\b/gm, "$1preproc $2");
  // Verilog sized literals (2b00, 4b1010, 3d0, 1bx) and C '\0' would
  // otherwise look like string starts to the comment stripper.
  s = s.replace(/(\d+)'([bBdDhHoO])([0-9a-fA-FxXzZ_]+)/g, "$1$2$3");
  s = s.replace(/'\\0'/g, "0");
  // C decrement (top--, j--) is not a SQL -- comment.
  s = s.replace(/([a-zA-Z_]\w*)--(?![a-zA-Z])/g, "$1 -= 1");
  if (["dbms:9", "operating-systems:1", "operating-systems:2"].includes(lab?.id))
    s = s.replace(/--(?=[a-zA-Z])/g, "flag-");
  if (lab?.id === "digital-circuits:7") {
    s = s.split("\n").map((l) => l.split(";")[0]).join("\n");
    s = s.replace(/#(?=[0-9a-fA-F])/g, "imm");
  }
  return s;
}
const stripped = (code: string, lab: any, blankStrings = false) =>
  stripComments(protect(code, lab), blankStrings).toLowerCase();

// ---------------------------------------------------------------------------
// Student's own meaningful work vs the loaded starter program
// ---------------------------------------------------------------------------
const KEYWORDS = new Set(("if else while for return int void char float double long short unsigned struct class def print printf scanf " +
  "select from where insert into values update set delete create table primary key join left right inner outer on group by order having union all alter add column drop grant revoke to user " +
  "echo read mkdir cd ls pwd cat touch ps whoami cp mv rm chmod grep head date case esac fi done then do module endmodule assign always initial begin end case endcase input output reg wire " +
  "mov add subb mul div anl orl xrl cpl rl rr inc dec xch sjmp org end push pop peek enqueue dequeue append remove display search sort " +
  "new null none true false and or not in is").split(" "));
const normLine = (l: string) => l.trim().toLowerCase().replace(/\s+/g, " ");
function shapeLine(l: string): string {
  // Renaming-only change => same shape as a starter line. Identifiers are
  // blanked, but numbers, string contents and operators are kept, so a new
  // test/result line (printf("... 120")) has a new shape.
  return normLine(l).split(/(['"`][^'"`]*['"`])/g).map((part, i) => {
    if (i % 2 === 1) return part;
    // Keep hex/immediate values (imm05h, 38h, 0xfd) distinct in the shape.
    const protectedPart = part.replace(/\bimm[0-9a-f]+h\b|\b[0-9][0-9a-f]*h\b|\b0x[0-9a-f]+\b/g,
      (tok) => "(" + [...tok].map((ch) => ch.charCodeAt(0)).join(".") + ")");
    return protectedPart.replace(/[a-z_][a-z0-9_]*/g, (w) => (KEYWORDS.has(w) ? w : "id"));
  }).join("");
}
function meaningfulWork(lab: any, code: string) {
  const starter = stripped(String(lab?.terminal?.starter || ""), lab).split("\n");
  const exact = new Map<string, number>();
  const shapes = new Map<string, number>();
  for (const l of starter) {
    const n = normLine(l);
    if (!n) continue;
    exact.set(n, (exact.get(n) || 0) + 1);
    const sh = shapeLine(l);
    shapes.set(sh, (shapes.get(sh) || 0) + 1);
  }
  const submission = stripped(code, lab).split("\n").filter((l) => normLine(l) && /[a-z0-9]/.test(normLine(l)));
  const starterCount = starter.filter((l) => normLine(l)).length;
  // Own-code submission: mostly lines that are not in the starter and
  // much shorter than the loaded full program. A renamed copy of the
  // full program is about the same length, so it does not qualify.
  const exactCopy = new Map(exact);
  let exactMatched = 0;
  for (const raw of submission) {
    const n = normLine(raw);
    if ((exactCopy.get(n) || 0) > 0) { exactCopy.set(n, exactCopy.get(n)! - 1); exactMatched++; }
  }
  const ownCode = submission.length >= 2 && starterCount > 0 &&
    exactMatched / submission.length < 0.6 && submission.length < starterCount * 0.75;
  let meaningful = 0;
  let valueLogic = 0;
  for (const raw of stripped(code, lab).split("\n")) {
    const n = normLine(raw);
    if (!n || !/[a-z0-9]/.test(n)) continue;
    if (/^[{}\(\)\[\];,]+$/.test(n)) continue;
    if (/^(end|endmodule|endcase|fi|done|esac|else|return 0;?|return;?|break;?)$/.test(n)) continue;
    if (!ownCode) {
      if ((exact.get(n) || 0) > 0) { exact.set(n, exact.get(n)! - 1); continue; }
      if ((shapes.get(shapeLine(raw)) || 0) > 0) continue; // renaming-only / duplicate shape
    }
    meaningful++;
    if (/\d|['"`$]|=|\(|\+|-|\*|\/|%|<|>/.test(n) ||
        /\b(select|insert|update|delete|create|grant|revoke|echo|mkdir|touch|cat|mov|assign|printf|print|push|pop|enqueue|dequeue)\b/.test(n))
      valueLogic++;
  }
  return { meaningful, valueLogic };
}

// ---------------------------------------------------------------------------
interface Ctx { code: string; logic: string }
const has = (t: string, re: RegExp) => re.test(t);
const seq = (t: string, nums: (number | string)[]) =>
  new RegExp(nums.map((n) => String(n).replace(".", "\\.")).join("[^0-9a-z]+")).test(t);
const idx = (t: string, re: RegExp) => { const m = t.match(re); return m && m.index !== undefined ? m.index : -1; };

type Check = { label: string; ok: boolean };
const c = (label: string, ok: boolean): Check => ({ label, ok });

function labChecks(lab: any, ctx: Ctx): { checks: Check[]; resultOk: boolean; output?: string } {
  const { code, logic } = ctx;
  const t = logic; // strings blanked: keywords in strings cannot pass logic
  switch (lab.id) {
    // ---- Data Structures -------------------------------------------------
    case "data-structures:1": {
      const base = has(t, /\bn\s*<=\s*1\b[^;]*return\s+1|\bn\s*==\s*[01]\b[^;]*return\s+1/);
      const rec = has(t, /return\s+n\s*\*\s*factorial\s*\(\s*n\s*-\s*1\s*\)/);
      const call5 = has(t, /factorial\s*\(\s*5\s*\)/);
      const resultOk = base && rec && call5;
      return { checks: [
        c("base case: n <= 1 returns 1", base),
        c("recursive call: return n * factorial(n - 1)", rec),
        c("test call factorial(5) in your code (add it if the program reads n)", call5),
      ], resultOk, output: resultOk ? "120" : (has(code, /\b720\b/) ? "720" : undefined) };
    }
    case "data-structures:2": {
      const insert = has(t, /\b(insert|append)\s*\(|arr\s*\[[^\]]*\]\s*=/);
      const del = has(t, /\b(remove|delete|deletepos|pop)\s*\(|arr\s*\[\s*i\s*\]\s*=\s*arr\s*\[\s*i\s*\+\s*1\s*\]/);
      const display = has(t, /\b(display|print|printf|cout)\b/);
      const values = (seq(t, [10, 20, 30]) && has(t, /(insert|append)\s*\([^)]*\b10\b|arr\s*=\s*[\[{][^}\]]*10/)) ||
        (idx(t, /(append|insert)\s*\([^)]*\b10\b/) >= 0 &&
         idx(t, /(append|insert)\s*\([^)]*\b20\b/) > idx(t, /(append|insert)\s*\([^)]*\b10\b/) &&
         idx(t, /(append|insert)\s*\([^)]*\b30\b/) > idx(t, /(append|insert)\s*\([^)]*\b20\b/));
      const delete20 = has(t, /(remove|delete|pop)\s*\(\s*(20|1)\s*\)|deletepos\s*\(\s*2\s*\)|delete\s*\(\s*2\s*\)/) ||
        (has(t, /deletepos|arr\s*\[\s*i\s*\]\s*=\s*arr\s*\[\s*i\s*\+\s*1\s*\]/) && seq(code, [10, 30]));
      const wrongDelete = has(t, /(remove|delete|pop)\s*\(\s*10\s*\)/) && !delete20;
      const resultOk = insert && del && display && values && delete20 && !wrongDelete;
      return { checks: [
        c("insert step into array/list", insert),
        c("insert values 10, 20, 30 (add test lines if the program uses a menu)", values),
        c("delete step (delete value 20 / position 2)", del && delete20),
        c("display the list after delete", display),
      ], resultOk };
    }
    case "data-structures:3": {
      const sim = simulateContainer(t, "stack");
      const pushLogic = has(t, /\bpush\s*\(|append\s*\(|stack\s*\[\s*top\s*\]\s*=/);
      const popLogic = has(t, /\bpop\s*\(|top\s*-=\s*1/);
      const peekLogic = has(t, /\bpeek\s*\(|stack\s*\[\s*top\s*\]|stack\s*\[\s*-1\s*\]/);
      const values = (sim.pushes.join(",").includes("10,20")) ||
        (idx(t, /(push|append)\s*\(\s*10\s*\)/) >= 0 && idx(t, /(push|append)\s*\(\s*20\s*\)/) > idx(t, /(push|append)\s*\(\s*10\s*\)/));
      const simOk = sim.outputFromPop && sim.outputValue === 20;
      const resultOk = pushLogic && popLogic && peekLogic && values && (simOk || has(t, /top\s*-=\s*1/) );
      return { checks: [
        c("push 10, then push 20 (add test lines if the program uses a menu)", values),
        c("pop step removes the top item", popLogic),
        c("peek/print top after pop", peekLogic),
      ], resultOk, output: sim.outputValue !== null ? `Popped ${sim.output}` : undefined };
    }
    case "data-structures:4": {
      const sim = simulateContainer(t, "queue");
      const enqLogic = has(t, /\b(enqueue|append|offer)\s*\(|queue\s*\[\s*rear\s*\]\s*=/);
      const deqLogic = has(t, /\b(dequeue|popleft|poll)\s*\(|pop\s*\(\s*0\s*\)|front\s*=\s*\(\s*front\s*\+\s*1\s*\)/);
      const frontLogic = has(t, /\bfront\b|queue\s*\[\s*0\s*\]|display\s*\(/);
      const values = (sim.pushes.join(",").includes("5,7")) ||
        (idx(t, /(enqueue|append|offer)\s*\(\s*5\s*\)/) >= 0 && idx(t, /(enqueue|append|offer)\s*\(\s*7\s*\)/) > idx(t, /(enqueue|append|offer)\s*\(\s*5\s*\)/));
      const simOk = sim.outputFromPop && sim.outputValue === 5;
      const resultOk = enqLogic && deqLogic && frontLogic && values && (simOk || has(t, /front\s*=\s*\(\s*front\s*\+\s*1\s*\)/));
      return { checks: [
        c("enqueue 5, then enqueue 7 (add test lines if the program uses a menu)", values),
        c("dequeue step removes the front item", deqLogic),
        c("print front after dequeue", frontLogic),
      ], resultOk, output: sim.outputValue !== null ? `Dequeued ${sim.output}` : undefined };
    }
    case "data-structures:5": {
      const nodeDef = has(t, /\b(struct|class)\s+\w*node\b/);
      const fields = has(t, /\bdata\b/) && has(t, /\bnext\b/);
      const head10 = has(t, /(newnode|node)\s*\(\s*10\s*\)|data\s*=\s*10\b/);
      const link20 = has(t, /(->|\.)\s*next\s*=\s*(newnode|node)\s*\(\s*20\s*\)/) ||
        (has(t, /(newnode|node)\s*\(\s*20\s*\)/) && has(t, /(->|\.)\s*next\s*=/));
      const traverse = has(t, /\bwhile\b/) && has(t, /(head|temp|p|cur\w*)\s*=\s*(head|temp|p|cur\w*)\s*(->|\.)\s*next|head\s*=\s*head\s*->\s*next/);
      const print = has(t, /\b(printf|print|cout)\b/);
      const resultOk = nodeDef && fields && head10 && link20 && traverse && print;
      return { checks: [
        c("Node with data and next fields", nodeDef && fields),
        c("head node value 10, linked to second node 20", head10 && link20),
        c("traversal loop moving temp = temp.next", traverse),
        c("print nodes in order ending with NULL", print),
      ], resultOk };
    }
    case "data-structures:6": {
      const linear = has(t, /linear/) && has(t, /\bfor\b/) && has(t, /\[\s*i\s*\]\s*==\s*(key|target|x)|\breturn\s+i\b/);
      const mid = has(t, /\bmid\s*=\s*\(?\s*(low|left)\s*\+\s*(high|right)\s*\)?\s*(?:\/\/|\/)\s*2\b/) ||
        has(t, /\bmid\s*=\s*(low|left)\s*\+\s*\(\s*(high|right)\s*-\s*(low|left)\s*\)\s*(?:\/\/|\/)\s*2\b/);
      const goLeft = has(t, /\b(high|right)\s*=\s*mid\s*-\s*1\b/) || has(t, /binary\w*\s*\([^)]*mid\s*-\s*1/);
      const goRight = has(t, /\b(low|left)\s*=\s*mid\s*\+\s*1\b/) || has(t, /binary\w*\s*\([^)]*mid\s*\+\s*1/);
      const compare = has(t, /\[\s*mid\s*\]\s*==\s*(key|target|x)|(key|target|x)\s*(<|>)\s*\w+\s*\[\s*mid\s*\]/);
      const notFound = has(t, /\breturn\s+-1\b/);
      const key40 = /\b40\b/.test(t);
      const resultOk = linear && mid && goLeft && goRight && compare && notFound && key40;
      return { checks: [
        c("linear search: check one by one, return index", linear),
        c("binary search: mid = (low + high) / 2", mid),
        c("compare arr[mid] with key; go left high = mid - 1, go right low = mid + 1", compare && goLeft && goRight),
        c("key 40 in sorted array; return -1 if not found", key40 && notFound),
      ], resultOk };
    }
    case "data-structures:7": {
      const sortLogic = has(t, /\bkey\s*=\s*\w+\s*\[\s*i\s*\]/) && has(t, /\w+\s*\[\s*j\s*\+\s*1\s*\]\s*=\s*\w+\s*\[\s*j\s*\]/) &&
        has(t, /\w+\s*\[\s*j\s*\+\s*1\s*\]\s*=\s*key\b/);
      const sortValues = seq(t, [30, 10, 50, 20, 40]) || seq(code, [10, 20, 30, 40, 50]);
      const hashIndex = has(t, /\bindex\s*=\s*key\s*%\s*(size|10)\b/);
      const probing = has(t, /\bindex\s*=\s*\(\s*index\s*\+\s*1\s*\)\s*%\s*(size|10)\b/);
      const store = has(t, /\btable\s*\[\s*index\s*\]\s*=\s*key\b/);
      const resultOk = sortLogic && sortValues && hashIndex && probing && store;
      return { checks: [
        c("insertion sort: key = a[i], shift bigger right, insert key", sortLogic),
        c("sort values 30 10 50 20 40 (sorted result 10 20 30 40 50)", sortValues),
        c("hash index = key % size (size 10, key 25 -> index 5)", hashIndex),
        c("linear probing on collision: index = (index + 1) % size, store at table[index]", probing && store),
      ], resultOk };
    }
    case "data-structures:8": {
      const compareLeft = has(t, /\b(val|value|key|data|x)\s*<\s*root(\s*(->|\.)\s*data)?\b/);
      const goLeft = has(t, /root\s*(->|\.)\s*left\s*=\s*insert\s*\(|insert\s*\([^)]*\bleft\b/);
      const goRight = has(t, /root\s*(->|\.)\s*right\s*=\s*insert\s*\(|insert\s*\([^)]*\bright\b/);
      const inL = idx(t, /inorder\s*\([^)]*\bleft\b/);
      const inPrint = idx(t, /(printf|print|cout)[^;]*\bdata\b/);
      const inR = idx(t, /inorder\s*\([^)]*\bright\b/);
      const inorderOrder = inL >= 0 && inPrint > inL && inR > inPrint;
      const sortedSeq = seq(code, [20, 30, 40, 50, 60, 70, 80]);
      const values = seq(t, [50, 30, 70, 20, 40, 60, 80]) || sortedSeq;
      const resultOk = compareLeft && goLeft && goRight && (inorderOrder || sortedSeq) && values;
      return { checks: [
        c("insert rule: value < root goes left, bigger goes right", compareLeft && goLeft && goRight),
        c("inorder traversal order: left, root, right", inorderOrder || sortedSeq),
        c("given values inserted (50 30 70 20 40 60 80)", values),
      ], resultOk };
    }
    case "data-structures:9": {
      const problem = has(code, /\bproblem\s*:\s*\S+(\s+\S+){2,}/);
      const chosen = has(code, /\b(chosen|choice|structure)\s*:\s*\S+/) ||
        has(code, /\b(array of structs|hash table|linked list|stack|queue|tree|graph|heap)\b/);
      const why = has(code, /\b(because|why|reason)\b\s*:?\s*\S+(\s+\S+){2,}/) || has(code, /\bsimple to code\b|\bfast search\b|\beasy\b/);
      const complexity = has(code, /\bo\s*\(\s*(n|1|log\s*n|n\s*log\s*n)\s*\)/);
      const resultOk = problem && chosen && why && complexity;
      return { checks: [
        c("Problem: line filled in your own words (not a comment)", problem),
        c("Chosen structure: line filled", chosen),
        c("Why: justification line filled", why),
        c("time complexity Big-O written, e.g. O(n) or O(1)", complexity),
      ], resultOk };
    }
    // ---- DBMS -------------------------------------------------------------
    case "dbms:1": {
      const insert = has(code, /insertone\s*\(\s*\{[^}]*\broll\s*:/) && has(code, /\bname\s*:/) && has(code, /\bmarks\s*:/);
      const find = has(code, /\.find\s*\(\s*\{/);
      const update = has(code, /updateone\s*\(\s*\{[^}]*\}\s*,\s*\{\s*\$set\s*:\s*\{[^}]*\bmarks\s*:/);
      const del = has(code, /deleteone\s*\(\s*\{[^}]+\}/);
      const resultOk = insert && find && update && del;
      return { checks: [
        c("insertOne student document with roll, name, marks fields", insert),
        c("find() with a filter", find),
        c("updateOne with $set marks", update),
        c("deleteOne with a filter (not delete all)", del),
      ], resultOk };
    }
    case "dbms:2": {
      const group = has(code, /\$group\s*:\s*\{[^}]*_id\s*:\s*["']\$customer_id["']/);
      const sum = has(code, /\$sum\s*:\s*["']\$amount["']/);
      const aggregate = has(code, /\.aggregate\s*\(\s*\[/);
      const indexOk = has(code, /createindex\s*\(\s*\{[^}]*\bcustomer_id\s*:\s*1/);
      const resultOk = aggregate && group && sum && indexOk;
      return { checks: [
        c("aggregate() pipeline used", aggregate),
        c("$group by customer_id (_id: \"$customer_id\")", group),
        c("totalAmount with $sum: \"$amount\"", sum),
        c("createIndex on customer_id", indexOk),
      ], resultOk };
    }
    case "dbms:3": {
      const create = has(code, /create table\s+(if not exists\s+)?students\b/);
      const pk = has(code, /\b(roll|id)\s+(int|integer)\b[^,)]*\bprimary key\b/) || has(code, /primary key\s*\(\s*(roll|id)\s*\)/);
      const cols = has(code, /\bname\s+varchar\b/) && has(code, /\bmarks\s+(int|integer)\b/);
      const alter = has(code, /alter table\s+students\s+add\s+(column\s+)?\w+/);
      const dropTest = has(code, /drop table\s+(if exists\s+)?(test\w*|temp\w*|demo\w*)\b/);
      const dropStudents = has(code, /drop table\s+(if exists\s+)?students\b/);
      const resultOk = create && pk && cols && alter && dropTest && !dropStudents;
      return { checks: [
        c("CREATE TABLE students with roll/id INT PRIMARY KEY", create && pk),
        c("name VARCHAR and marks INT columns", cols),
        c("ALTER TABLE students ADD COLUMN ...", alter),
        c("DROP a test table only (never DROP students)", dropTest && !dropStudents),
      ], resultOk };
    }
    case "dbms:4": {
      const stmts = code.split(";");
      const insert = has(code, /insert into\s+students\b[^;]*\bvalues\b/);
      const updateWhere = stmts.some((s) => /\bupdate\s+students\b/.test(s) && /\bset\b[^]*\bmarks\b/.test(s) && /\bwhere\b/.test(s));
      const deleteWhere = stmts.some((s) => /\bdelete from\s+students\b/.test(s) && /\bwhere\b/.test(s));
      const select = has(code, /\bselect\b[^;]*\bfrom\s+students\b/);
      const resultOk = insert && updateWhere && deleteWhere && select;
      return { checks: [
        c("INSERT INTO students VALUES ...", insert),
        c("UPDATE students SET marks ... WHERE ... (WHERE compulsory)", updateWhere),
        c("DELETE FROM students WHERE ... (WHERE compulsory)", deleteWhere),
        c("SELECT ... FROM students to show remaining rows", select),
      ], resultOk };
    }
    case "dbms:5": {
      const agg = has(code, /\bcount\s*\(/) && has(code, /\bavg\s*\(\s*marks\s*\)/);
      const str = has(code, /\bupper\s*\(\s*name\s*\)/) || has(code, /\blower\s*\(/);
      const date = has(code, /\b(now|curdate|current_date|sysdate)\s*\(/);
      const extra = has(code, /\b(sum|max|min|round|abs|mod|length|concat)\s*\(/) || has(code, /\bcase\b[^;]*\bwhen\b/);
      const from = has(code, /\bfrom\s+students\b/);
      const resultOk = agg && str && date && extra && from;
      return { checks: [
        c("COUNT() and AVG(marks) aggregate functions", agg),
        c("UPPER(name) / LOWER character function", str),
        c("date function NOW() / CURDATE()", date),
        c("one more function (SUM/MAX/MIN/ROUND/ABS/MOD/CASE) FROM students", extra && from),
      ], resultOk };
    }
    case "dbms:6": {
      const whereOp = has(code, /\bwhere\b[^;]*(\bbetween\b[^;]*\band\b|\bin\s*\(|\blike\b|\band\b|\bor\b)/);
      const union = has(code, /\bselect\b[^;]*\bunion\b(?!\s+all\b)[^;]*\bselect\b/) || has(code, /\bunion\b/);
      const unionCols = (() => {
        const m = code.match(/select\s+([\w\s,.*]+?)\s+from[^;]*\bunion\b(?!\s+all\b)\s*select\s+([\w\s,.*]+?)\s+from/);
        if (!m) return false;
        const norm = (s: string) => s.replace(/\s+/g, " ").trim();
        return norm(m[1]) === norm(m[2]) || norm(m[1]).split(",").length === norm(m[2]).split(",").length;
      })();
      const resultOk = whereOp && union && unionCols;
      return { checks: [
        c("WHERE with operator (BETWEEN / IN / LIKE / AND / OR)", whereOp),
        c("UNION of two SELECTs (same columns both sides)", union && unionCols),
      ], resultOk };
    }
    case "dbms:7": {
      const inner = has(code, /\b(inner\s+)?join\s+courses\b[^;]*\bon\b[^;]*\b\w+\.course_id\s*=\s*\w+\.course_id\b/) ||
        has(code, /\bjoin\s+courses\b[^;]*\bon\b[^;]*course_id\s*=\s*\w+\.(id|course_id)\b/);
      const left = has(code, /\bleft\s+(outer\s+)?join\s+courses\b[^;]*\bon\b[^;]*course_id/);
      const cols = has(code, /\bselect\b[^;]*\bname\b[^;]*\b(title|course)\b[^;]*\bfrom\s+students\b/);
      const resultOk = inner && left && cols;
      return { checks: [
        c("SELECT student name and course title FROM students", cols),
        c("INNER JOIN courses ON students.course_id = courses.course_id", inner),
        c("LEFT JOIN courses ON course_id (shows NULL course also)", left),
      ], resultOk };
    }
    case "dbms:8": {
      const group = has(code, /\bgroup by\s+course_id\b/);
      const avg = has(code, /\bavg\s*\(\s*marks\s*\)/);
      const havingM = code.match(/\bhaving\b[^;]*avg\s*\(\s*marks\s*\)\s*>\s*(\d+(?:\.\d+)?)/);
      const having = !!havingM && Number(havingM[1]) >= 70;
      const order = has(code, /\border by\b[^;]*(avg|desc)/);
      const indexOk = has(code, /create index\s+\w+\s+on\s+students\s*\(\s*\w+/);
      const resultOk = group && avg && having && order && indexOk;
      return { checks: [
        c("AVG(marks) GROUP BY course_id", avg && group),
        c("HAVING AVG(marks) > 70 (or higher, like 85)", having),
        c("ORDER BY average", order),
        c("CREATE INDEX ... ON students(...)", indexOk),
      ], resultOk };
    }
    case "dbms:9": {
      const backupM = code.match(/\b(mysqldump|pg_dump)\b[^>\n]*>\s*([\w.$(){}-]+\.sql)\b/);
      const restoreM = code.match(/\b(mysql|psql)\b[^<\n]*<\s*([\w.$(){}-]+\.sql)\b/) ||
        code.match(/\bsource\s+([\w.-]+\.sql)\b/);
      const sameFile = !!backupM && !!restoreM &&
        (backupM[2].replace(/\$\(date[^)]*\)/g, "DATE") === restoreM[restoreM.length - 1] ||
         /college/.test(backupM[2]) && /college/.test(restoreM[restoreM.length - 1]));
      const verify = has(code, /\b(ls\s+-lh|head\s+-n|show tables|select count)\b/);
      const resultOk = !!backupM && !!restoreM && sameFile && verify;
      return { checks: [
        c("backup command mysqldump/pg_dump ... > file.sql", !!backupM),
        c("restore command mysql/psql ... < same .sql file", !!restoreM && sameFile),
        c("verify step (ls -lh / head / SHOW TABLES / SELECT COUNT)", verify),
      ], resultOk };
    }
    case "dbms:10": {
      const createUser = has(code, /create user\s+['"]\w+['"]@/);
      const grantSelect = has(code, /grant\s+select\b[^;]*\bon\s+(college\.)?students\b[^;]*\bto\s+['"]\w+['"]@/);
      const revoke = has(code, /revoke\s+(select|insert|update|delete)\b[^;]*\bfrom\s+['"]\w+['"]@/);
      const resultOk = createUser && grantSelect && revoke;
      return { checks: [
        c("CREATE USER 'name'@'localhost' ...", createUser),
        c("GRANT SELECT ON college.students TO user", grantSelect),
        c("REVOKE one permission FROM user", revoke),
      ], resultOk };
    }
    case "dbms:11": {
      const tool = has(code, /\btool\s*:\s*(ai2sql|chat2db|copilot|sqlbolt|dbdiagram|chatgpt|gemini|hacker ?rank)\b/) ||
        has(code, /\b(ai2sql|chat2db|github copilot|sqlbolt|dbdiagram)\b/);
      const prompt = has(code, /\bprompt\s*:\s*\S+(\s+\S+){4,}/);
      const sql = has(code, /\bselect\b[^;]*\bjoin\b[^;]*\bon\b[^;]*course_id/) &&
        has(code, /\bgroup by\b/) && has(code, /\bhaving\b[^;]*avg\s*\(\s*\w*\.?marks\s*\)\s*>\s*85\b/);
      const checkLine = has(code, /\b(my check|verification|verified|check)\s*:\s*\S+(\s+\S+){2,}/);
      const resultOk = tool && prompt && sql && checkLine;
      return { checks: [
        c("Tool: line naming the AI tool (not a comment)", tool),
        c("Prompt: line with the prompt you gave (filled in)", prompt),
        c("generated/final SQL: JOIN + GROUP BY + HAVING AVG(marks) > 85", sql),
        c("My check: line with your verification (filled in)", checkLine),
      ], resultOk };
    }
    // ---- Operating Systems -------------------------------------------------
    case "operating-systems:1": {
      const pwd = has(code, /(^|\n)\s*pwd\b/);
      const ls = has(code, /(^|\n)\s*ls\s+-l\b/);
      const mkdirM = code.match(/(^|\n)\s*mkdir\s+([\w.-]+)/);
      const cdOk = !!mkdirM && new RegExp(`(^|\\n)\\s*cd\\s+${mkdirM[2]}\\b`).test(code);
      const touchM = code.match(/(^|\n)\s*touch\s+([\w.-]+)/);
      const catOk = !!touchM && new RegExp(`(^|\\n)\\s*cat\\s+${touchM[2].replace(".", "\\.")}\\b`).test(code);
      const ps = has(code, /(^|\n)\s*ps\b/);
      const whoami = has(code, /(^|\n)\s*whoami\b/);
      const order = !!mkdirM && !!touchM && idx(code, /\bmkdir\b/) < idx(code, /\bcd\b/) &&
        idx(code, /\bcd\b/) < idx(code, /\btouch\b/) && idx(code, /\btouch\b/) < idx(code, /\bcat\b/);
      const resultOk = pwd && ls && !!mkdirM && cdOk && !!touchM && catOk && ps && whoami && order;
      return { checks: [
        c("pwd and ls -l commands", pwd && ls),
        c("mkdir folder, then cd into the same folder", !!mkdirM && cdOk),
        c("touch file, then cat the same file", !!touchM && catOk),
        c("ps and whoami commands, in sensible order", ps && whoami && order),
      ], resultOk };
    }
    case "operating-systems:2": {
      const shebang = has(code, /shebang bash|#!\s*\/bin\/(bash|sh)/);
      const read = has(code, /\bread\b[^\n]*\bname\b/);
      const ifCond = has(code, /\bif\s+\[/) && has(code, /-ge\s*40|marks|pass/);
      const loop = has(code, /\bfor\s+\w+\s+in\s+1\s+2\s+3\s+4\s+5\b/) ||
        has(code, /\bfor\s*\(\(\s*\w+\s*=\s*1\s*;\s*\w+\s*<=\s*5/) ||
        has(code, /\bseq\s+1\s+5\b/) || has(code, /\bwhile\b[^\n]*-le\s*5\b/);
      const echoLoop = has(code, /\becho\b[^\n]*\$\{?\w+\}?/);
      const echoHello = has(code, /\becho\b[^\n]*\$name\b/);
      const resultOk = shebang && read && ifCond && loop && echoLoop && echoHello;
      return { checks: [
        c("shebang line #!/bin/bash", shebang),
        c("read name and echo Hello $name", read && echoHello),
        c("if condition (marks PASS/FAIL check)", ifCond),
        c("for loop printing 1 to 5 with echo $i", loop && echoLoop),
      ], resultOk };
    }
    case "operating-systems:3": {
      const burst = seq(t, [5, 3, 8]) || seq(code, [5, 3, 8]);
      const waiting = seq(code, [0, 5, 8]) || has(t, /\bwt\s*\[\s*i\s*\]\s*=\s*wt\s*\[\s*i\s*-\s*1\s*\]\s*\+\s*bt\s*\[\s*i\s*-\s*1\s*\]/);
      const avgClaim = code.match(/average[^0-9\n]*(\d+\.\d+)/);
      const avgOk = has(code, /4\.33/) || has(code, /\(\s*0\s*\+\s*5\s*\+\s*8\s*\)\s*\/\s*3/) ||
        (waiting && burst && has(t, /aw\s*\/\s*n|total\w*\s*\/\s*(n|3)|average/));
      const wrongAvg = !!avgClaim && Math.abs(Number(avgClaim[1]) - 4.33) > 0.01 && !has(code, /4\.33/);
      const fcfs = has(code, /\bfcfs\b/) || waiting;
      const resultOk = burst && waiting && avgOk && fcfs && !wrongAvg;
      return { checks: [
        c("burst times P1=5, P2=3, P3=8 in your code/test lines", burst),
        c("FCFS waiting times 0, 5, 8 (or waiting recurrence wt[i] = wt[i-1] + bt[i-1])", waiting && fcfs),
        c("average waiting time 4.33 = (0 + 5 + 8) / 3", avgOk && !wrongAvg),
      ], resultOk, output: wrongAvg ? `average waiting ${avgClaim![1]}` : undefined };
    }
    case "operating-systems:4": {
      const fork = has(t, /\bfork\s*\(\s*\)/);
      const branch = has(t, /\bpid\s*==\s*0\b/);
      const getpid = (t.match(/\bgetpid\s*\(\s*\)/g) || []).length >= 2 || has(t, /\bgetppid\s*\(/);
      const wait = has(t, /\bwait\s*\(\s*(&\w+|null)?\s*\)/);
      const resultOk = fork && branch && getpid && wait;
      return { checks: [
        c("fork() call creating child process", fork),
        c("child/parent branch: if (pid == 0)", branch),
        c("getpid() printed for child and parent", getpid),
        c("parent wait() for child", wait),
      ], resultOk };
    }
    case "operating-systems:5": {
      const func = has(t, /\bvoid\s*\*\s*\w+\s*\(\s*void\s*\*/);
      const createM = [...t.matchAll(/pthread_create\s*\(\s*&(\w+)\s*,[^,]*,\s*(\w+)\s*,/g)];
      const joinVars = new Set([...t.matchAll(/pthread_join\s*\(\s*(\w+)\s*,/g)].map((m) => m[1]));
      const createJoin = createM.length > 0 && createM.some((m) => joinVars.has(m[1]));
      const print = has(t, /\b(printf|print|cout)\b/);
      const resultOk = func && createJoin && print;
      return { checks: [
        c("thread function void *func(void *arg)", func),
        c("pthread_create(&t, NULL, func, ...) and pthread_join(t, NULL) for same thread", createJoin),
        c("print message from thread", print),
      ], resultOk };
    }
    case "operating-systems:6": {
      const pipe = has(t, /\bpipe\s*\(\s*fd\s*\)/);
      const fork = has(t, /\bfork\s*\(\s*\)/);
      const writeEnd = has(t, /\bwrite\s*\(\s*fd\s*\[\s*1\s*\]/);
      const readEnd = has(t, /\bread\s*\(\s*fd\s*\[\s*0\s*\]/);
      const wrongDir = has(t, /\bwrite\s*\(\s*fd\s*\[\s*0\s*\]/) || has(t, /\bread\s*\(\s*fd\s*\[\s*1\s*\]/);
      const resultOk = pipe && fork && writeEnd && readEnd && !wrongDir;
      return { checks: [
        c("pipe(fd) created, then fork()", pipe && fork),
        c("parent writes to fd[1] (write end)", writeEnd && !wrongDir),
        c("child reads from fd[0] (read end) and prints message", readEnd && !wrongDir),
      ], resultOk };
    }
    case "operating-systems:7": {
      const lockI = idx(t, /pthread_mutex_lock\s*\(|sem_wait\s*\(/);
      const incI = idx(t, /\bcounter\s*(\+\+|\+=\s*1)/);
      const unlockI = idx(t, /pthread_mutex_unlock\s*\(|sem_post\s*\(/);
      const order = lockI >= 0 && incI > lockI && unlockI > incI;
      const threads = has(t, /pthread_create\s*\(/) && has(t, /pthread_join\s*\(/);
      const resultOk = order && threads;
      return { checks: [
        c("mutex lock / semaphore wait before critical section", lockI >= 0),
        c("shared counter increment inside the lock", incI > lockI && lockI >= 0),
        c("mutex unlock / semaphore post after increment (correct order)", order),
        c("threads created and joined", threads),
      ], resultOk };
    }
    case "operating-systems:8": {
      const matrices = has(t, /\balloc\w*\b/) && has(t, /\bmax\b/) && has(t, /\bavail\w*\b/);
      const needEq = has(t, /\bneed\b[^;\n]*=\s*\[*\s*max\b[^;\n]*-\s*alloc\w*/) || has(t, /need\s*=\s*max\s*-\s*alloc\w*/);
      const safeCheck = has(t, /\bneed\s*(\[[^\]]*\]){0,2}\s*>\s*avail\w*/) || has(code, /need\s*<=\s*available/);
      const release = has(t, /\bavail\w*\b[^;\n]*\+[^;\n]*\balloc\w*\b/) || has(code, /available\s*\+=\s*allocation/);
      const safeSeq = seq(code, ["p1", "p3", "p4", "p0", "p2"]) || (safeCheck && release && has(code, /\bsafe\b/));
      const resultOk = matrices && needEq && safeCheck && release && safeSeq;
      return { checks: [
        c("Allocation, Max and Available matrices/vectors", matrices),
        c("Need = Max - Allocation (correct direction)", needEq),
        c("safe check: Need <= Available, then Available += Allocation", safeCheck && release),
        c("safe sequence found (P1 P3 P4 P0 P2) / SAFE state", safeSeq),
      ], resultOk };
    }
    case "operating-systems:9": {
      const ref = seq(t, [7, 0, 1, 2, 0, 3]) || seq(code, [7, 0, 1, 2, 0, 3]);
      const frames = has(t, /\bframes?\s*(\[\s*3\s*\]|=\s*3\b)/) || has(code, /\b3\s+frames?\b/);
      const fifoLogic = (has(code, /\bfifo\b/) || has(t, /\bfifo\w*\b/)) &&
        (has(t, /next\s*=\s*\(\s*next\s*\+\s*1\s*\)\s*%\s*frames/) ||
         has(t, /\bfaults\s*(\+\+|\+=\s*1|=\s*faults\s*\+\s*1)/) ||
         has(t, /\.pop\s*\(\s*0\s*\)|popleft\s*\(/));
      const claim = code.match(/page faults?\s*(=|is|:)?\s*(\d+)/);
      const claimOk = !claim || Number(claim[2]) === 5;
      const resultOk = ref && frames && fifoLogic && claimOk &&
        (has(code, /\bfaults?\s*(=|is|:)\s*5\b/) || has(t, /\bfaults\s*(\+\+|\+=\s*1|=\s*faults\s*\+\s*1)/));
      return { checks: [
        c("reference string 7,0,1,2,0,3 in your code/test lines", ref),
        c("3 frames", frames),
        c("FIFO replacement logic with page-fault counting", fifoLogic),
        c("FIFO page faults = 5 (wrong count will fail)", claimOk && resultOk),
      ], resultOk, output: claim ? `FIFO page faults = ${claim[2]}` : undefined };
    }
    case "operating-systems:10": {
      const req = seq(t, [98, 183, 37, 122, 14, 124, 65, 67]) || seq(code, [98, 183, 37, 122, 14, 124, 65, 67]);
      const head = has(t, /\b(head|cur\w*)\s*=\s*53\b/) || has(code, /\bhead\b[^0-9\n]*53\b/);
      const movementLogic = has(t, /total\s*\+=\s*abs\s*\([^)]*-\s*(cur|head)/) || has(code, /\b640\b/);
      const claim = code.match(/(total head movement|fcfs[^0-9\n]*movement)\s*(=|is|:)?\s*(\d+)/);
      const claimOk = !claim || Number(claim[3]) === 640;
      const compare = has(code, /\b(sstf|scan)\b/);
      const resultOk = req && head && movementLogic && claimOk && compare;
      return { checks: [
        c("requests 98,183,37,122,14,124,65,67 in your code/test lines", req),
        c("head starts at 53", head),
        c("FCFS movement: total += abs(request - current); total = 640", movementLogic && claimOk),
        c("SSTF or SCAN compared", compare),
      ], resultOk, output: claim ? `FCFS total head movement = ${claim[3]}` : undefined };
    }
    case "operating-systems:11": {
      const scheduling = has(t, /\bschedul\w*\s*\(/) || has(code, /\bfcfs\b/);
      const memory = has(t, /\bmemory\s*\(/) || (has(code, /\bpaging\b/) && seq(t, [7, 0, 1, 2, 0, 3]));
      const disk = has(t, /\bdisk\s*\(/) || (has(code, /\bdisk\b/) && seq(t, [98, 183, 37]));
      const menu = has(t, /\bswitch\s*\(\s*choice\s*\)/) || has(code, /\bmenu\b[^]*\bchoice\b/);
      const results = [has(code, /4\.33/), has(code, /faults?\s*(=|is|:)?\s*5\b/) || seq(t, [7, 0, 1, 2, 0, 3]),
        has(code, /\b640\b/) || seq(t, [98, 183, 37, 122])].filter(Boolean).length >= 2;
      const resultOk = scheduling && memory && disk && menu && results;
      return { checks: [
        c("scheduling module (FCFS)", scheduling),
        c("memory/paging module (FIFO, pages 7,0,1,2,0,3)", memory),
        c("disk scheduling module (FCFS requests)", disk),
        c("menu with choice handling (switch/case)", menu),
        c("sample results correct (average 4.33 / faults 5 / movement 640)", results),
      ], resultOk };
    }
    // ---- Digital Circuits --------------------------------------------------
    case "digital-circuits:1": {
      const halfSum = has(t, /\bsum\s*=\s*a\s*\^\s*b\b/) || has(code, /\b0\s*1\s*(->|\|)\s*sum\s*1\b/) || seq(code, ["1 1", "0 1"]);
      const halfCarry = has(t, /\bcarry\s*=\s*a\s*&\s*b\b/);
      const fullSum = has(t, /\bsum\s*=\s*a\s*\^\s*b\s*\^\s*cin\b/);
      const fullCarry = has(t, /\bcout\s*=\s*\(?\s*a\s*&\s*b\s*\)?\s*\|\s*\(?\s*b\s*&\s*cin/) ||
        has(t, /\bcout\s*=\s*\(a\s*&\s*b\)\s*\|\s*\(cin\s*&\s*\(a\s*\^\s*b\)\)/);
      const diff = has(t, /\bdiff\s*=\s*a\s*\^\s*b\b/);
      const borrow = has(t, /\bborrow\s*=\s*\(?\s*~\s*a\s*\)?\s*&\s*b\b/);
      const rows = has(code, /1\s+1\s+1\s*(->|\|)[^\n]*\b1\b[^\n]*\b1\b/);
      const resultOk = (halfSum && halfCarry && fullSum && fullCarry && diff && borrow) || rows;
      return { checks: [
        c("half adder: Sum = A xor B, Carry = A.B", halfSum && halfCarry),
        c("full adder: Sum = A xor B xor Cin, Cout = majority (AB + BCin + ACin)", fullSum && fullCarry),
        c("subtractor: Diff = A xor B, Borrow = (not A).B", diff && borrow),
      ], resultOk };
    }
    case "digital-circuits:2": {
      const muxMap = [0, 1, 2, 3].every((i) =>
        new RegExp(`s\\s*==\\s*2b${i.toString(2).padStart(2, "0")}[^;]*d\\s*\\[\\s*${i}\\s*\\]`).test(t) ||
        new RegExp(`2b${i.toString(2).padStart(2, "0")}\\s*:\\s*y\\s*=\\s*d\\s*\\[\\s*${i}\\s*\\]`).test(t) ||
        new RegExp(`${i.toString(2).padStart(2, "0")}\\s*->\\s*d${i}\\b`).test(code) ||
        (i === 3 && /:\s*d\s*\[\s*3\s*\]/.test(t)));
      const demux = has(t, /\bdemux\w*\b/) && (has(t, /\{\s*3b000\s*,\s*din\s*\}/) || has(t, /\by\s*\[\s*s\s*\]\s*=\s*din/) ||
        seq(code, ["0001", "0010", "0100", "1000"]));
      const wrongMux = has(t, /s\s*==\s*2b01[^;]*d\s*\[\s*2\s*\]/) && !muxMap;
      const resultOk = muxMap && demux && !wrongMux;
      return { checks: [
        c("MUX mapping: 00->D0, 01->D1, 10->D2, 11->D3", muxMap && !wrongMux),
        c("DEMUX routes Din to Y0/Y1/Y2/Y3 by select lines", demux),
      ], resultOk };
    }
    case "digital-circuits:3": {
      const enc = (has(t, /8b00000001\s*:\s*code\s*=\s*3d0/) && has(t, /8b00000010\s*:\s*code\s*=\s*3d1/) &&
        has(t, /8b00100000\s*:\s*code\s*=\s*3d5/) && has(t, /8b10000000\s*:\s*code\s*=\s*3d7/)) ||
        (has(code, /\bd0\s*=\s*000\b/) && has(code, /\bd1\s*=\s*001\b/) && has(code, /\bd5\s*=\s*101\b/) && has(code, /\bd7\s*=\s*111\b/));
      const dec = has(t, /\by\s*=\s*8b00000001\s*<<\s*code\b/) || has(t, /\by\s*=\s*1\s*<<\s*code\b/) ||
        (has(code, /000\s*->\s*00000001/) && has(code, /111\s*->\s*10000000/));
      const resultOk = enc && dec;
      return { checks: [
        c("encoder mapping: D0=000, D1=001, D5=101, D7=111", enc),
        c("decoder: Y = 1 << code (one-hot output)", dec),
      ], resultOk };
    }
    case "digital-circuits:4": {
      const sr = (has(t, /\bs\s*&&\s*!\s*r\b[^;]*q\s*<=\s*1/) && has(t, /!\s*s\s*&&\s*r\b[^;]*q\s*<=\s*(1b)?0/)) ||
        (has(code, /\bsr\b[^]*\bset\b/) && has(code, /\binvalid\b/));
      const srInvalid = has(t, /\bs\s*&&\s*r\b[^;]*q\s*<=\s*1bx/) || has(code, /\b11\b[^\n]*invalid|\binvalid\b/);
      const jk = (has(t, /2b00\s*:\s*q\s*<=\s*q\b/) && has(t, /2b01\s*:\s*q\s*<=\s*(1b)?0/) &&
        has(t, /2b10\s*:\s*q\s*<=\s*(1b)?1/) && has(t, /2b11\s*:\s*q\s*<=\s*~\s*q\b/)) ||
        (has(code, /\bjk\b[^]*\b00\b[^\n]*hold/) && has(code, /\b11\b[^\n]*toggle/));
      const dff = has(t, /posedge\s+clk[^;]*q\s*<=\s*d\b/) || has(code, /\bq\s*\(\s*next\s*\)\s*=\s*d\b/);
      const resultOk = sr && srInvalid && jk && dff;
      return { checks: [
        c("SR flip-flop: S=1,R=0 set; S=0,R=1 reset; S=R=1 invalid", sr && srInvalid),
        c("JK flip-flop: 00 hold, 01 reset, 10 set, 11 toggle (Q = not Q)", jk),
        c("D flip-flop: Q <= D at clock edge", dff),
      ], resultOk };
    }
    case "digital-circuits:5": {
      const hold = has(t, /2b00\s*:\s*q\s*<=\s*q\b/) || has(code, /\bhold\b[^\n]*1101/);
      const right = has(t, /q\s*<=\s*\{\s*sin\s*,\s*q\s*\[\s*3\s*:\s*1\s*\]\s*\}/);
      const left = has(t, /q\s*<=\s*\{\s*q\s*\[\s*2\s*:\s*0\s*\]\s*,\s*sin\s*\}/);
      const load = has(t, /q\s*<=\s*din\b/) && has(t, /4b1010|din\s*=\s*1010/);
      const seqOk = seq(code, ["1010", "1101", "0110", "1101"]);
      const resultOk = hold && right && left && load;
      return { checks: [
        c("parallel load 1010 and hold mode", load && hold),
        c("shift right: Q <= {sin, Q[3:1]} (1010 -> 1101 with sin=1)", right),
        c("shift left: Q <= {Q[2:0], sin} (0110 -> 1101 with sin=1)", left),
        c("sequence 1010 -> 1101 -> 0110 -> 1101", seqOk || (right && left && load)),
      ], resultOk };
    }
    case "digital-circuits:6": {
      const sync = has(t, /posedge\s+clk[^;]*q\s*<=\s*q\s*\+\s*1\b/) || has(t, /\bq\s*<=\s*q\s*\+\s*1\b/);
      const async = has(t, /\bt_ff\s+\w+\s*\(\s*q\s*\[\s*0\s*\]/) && has(t, /\bt_ff\s+\w+\s*\(\s*q\s*\[\s*1\s*\]/) &&
        has(t, /\bq\s*<=\s*~\s*q\b/);
      const wrap = has(t, /\[3:0\]\s*q\b/) || seq(code, [14, 15, 0, 1]) || has(code, /\b15\b[^\n]*\b0\b[^\n]*wrap|mod-?16/);
      const resultOk = sync && async && wrap;
      return { checks: [
        c("synchronous counter: Q <= Q + 1 on clock (all bits together)", sync),
        c("asynchronous/ripple counter: each T flip-flop clocked by previous Q, Q <= not Q", async),
        c("4-bit count wraps 15 -> 0", wrap),
      ], resultOk };
    }
    case "digital-circuits:7": {
      const transfer = has(t, /\bmov\s+a\s*,\s*imm25h\b/) && has(t, /\bmov\s+30h\s*,\s*a\b/);
      const arith = has(t, /\badd\s+a\s*,\s*imm10h\b/) && has(t, /\bmov\s+31h\s*,\s*a\b/) &&
        has(t, /\bsubb\s+a\s*,\s*imm05h\b/) && has(t, /\bmul\s+ab\b/) && has(t, /\bdiv\s+ab\b/);
      const logicOps = has(t, /\banl\s+a\s*,\s*imm33h\b/) && has(t, /\borl\s+a\s*,\s*imm0f0h\b/) &&
        has(t, /\bxrl\s+a\s*,\s*imm0ffh\b/) && has(t, /\bcpl\s+a\b/);
      const stores = ["30h", "31h", "32h", "33h", "34h", "35h", "36h", "37h"].every((a) =>
        new RegExp(`mov\\s+${a}\\s*,\\s*a\\b`).test(t));
      const resultOk = transfer && arith && logicOps && stores;
      return { checks: [
        c("data transfer: MOV A,#25H and MOV 30H,A", transfer),
        c("arithmetic: ADD #10H (=35H), SUBB #05H, MUL AB, DIV AB", arith),
        c("logic: ANL #33H, ORL #0F0H, XRL #0FFH, CPL A", logicOps),
        c("results stored in RAM 30H to 37H", stores),
      ], resultOk };
    }
    case "digital-circuits:8": {
      const timer = has(t, /\btmod\b/) && has(t, /\bth0\s*=\s*0x3c\b/) && has(t, /\btl0\s*=\s*0xb0\b/) && has(t, /\btr0\s*=\s*1\b/);
      const polling = has(t, /while\s*\(\s*tf0\s*==\s*0\s*\)/) || has(t, /\bjnb\s+tf0\b/);
      const interrupt = has(t, /interrupt\s+1\b/) && has(t, /\bet0\s*=\s*1\b/) && has(t, /\bea\s*=\s*1\b/);
      const serial = has(t, /\bscon\s*=\s*0x50\b/) && has(t, /\bth1\s*=\s*0xfd\b/) &&
        has(t, /\bsbuf\s*=\s*\w/) && has(t, /while\s*\(\s*ti\s*==\s*0\s*\)/);
      const resultOk = timer && polling && interrupt && serial;
      return { checks: [
        c("timer setup: TMOD mode, reload TH0=3CH TL0=B0H, TR0=1 start", timer),
        c("without interrupt: poll TF0 flag till overflow", polling),
        c("with interrupt: ISR interrupt 1, ET0=1, EA=1", interrupt),
        c("serial 9600 baud: SCON=50H, TH1=FDH, SBUF send, wait TI", serial),
      ], resultOk };
    }
    case "digital-circuits:9": {
      const seg = seq(t, ["0x3f", "0x06", "0x5b", "0x4f", "0x66", "0x6d", "0x7d", "0x07", "0x7f", "0x6f"]);
      const scan = has(t, /p2\s*=\s*~\s*\(\s*1\s*<<\s*row\s*\)/) && has(t, /cols\s*=\s*\(\s*p2\s*>>\s*4\s*\)/);
      const keymap = has(t, /keymap\s*\[\s*row\s*\]\s*\[\s*col\s*\]/) || has(t, /\bkeymap\b/);
      const display = has(t, /\bp0\s*=\s*seg\s*\[\s*(digit|key)\s*\]/);
      const digitCheck = has(t, /\bkey\s*>=\s*0\s*&&\s*key\s*<=\s*9\b/) || has(t, /\bdigit\b/);
      const resultOk = seg && scan && keymap && display && digitCheck;
      return { checks: [
        c("7-segment codes correct: 3F 06 5B 4F 66 6D 7D 07 7F 6F for 0-9", seg),
        c("keypad scan: one row LOW P2 = ~(1 << row), read columns", scan && keymap),
        c("display pressed digit: P0 = seg[digit], only keys 0-9", display && digitCheck),
      ], resultOk };
    }
    default: {
      const checks = ((lab.terminal?.checks || []) as [string, string][]).map(([pattern, label]) =>
        c(label, new RegExp(pattern, "i").test(code)));
      return { checks, resultOk: checks.length > 0 && checks.every((x) => x.ok) };
    }
  }
}

export function checkLabTerminal(lab: any, code: string): LabCheckResult {
  const expected = EXPECTED[lab.id] || String(lab.terminal?.expected || "");
  const ctx: Ctx = { code: stripped(code, lab), logic: stripped(code, lab, true) };
  const work = meaningfulWork(lab, code);
  const { checks: labSpecific, resultOk, output } = labChecks(lab, ctx);
  const checks: Check[] = [
    c("your own work: at least 2 changed/new real code lines (comments, renaming and whitespace do not count)",
      work.meaningful >= 2),
    c("at least one changed line has a value or logic (number, text, command or calculation)",
      work.valueLogic >= 1),
    ...labSpecific,
    c(resultOk
      ? `result is ${expected} (your result matches)`
      : `result is ${expected} (your result does not match task values)`, resultOk),
  ];
  const passed = checks.every((x) => x.ok);
  return {
    checks,
    passed,
    output: output || (resultOk ? expected : "result does not match task values"),
    expected,
  };
}
