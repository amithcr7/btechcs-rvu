// Coding Practice checker: steps AND output/values are checked.
//
// Student code is NEVER executed (no eval, no subprocess). For the stack and
// queue challenges we safely simulate the push/pop (enqueue/dequeue)
// operations in order and compute what the code would print, so wrong values
// (e.g. pushing 1 and 2 when the task says 10 and 20) fail with the real
// printed output shown. For the other challenges we check the exact task
// values/logic (data = 10, marks > 80, INSERT values 1/'Asha'/90, ...).
// Comments are stripped first, so starter comments and comment keywords
// can never pass a check.

export interface CodeCheck { label: string; ok: boolean }
export interface CodeCheckResult { checks: CodeCheck[]; passed: boolean; output: string }

// Remove //, /* */, # and -- comments without touching comment markers
// inside quoted strings ('Asha #1' stays intact). Newlines are preserved so
// line order still means something. Triple-quoted blocks (Python docstrings,
// often used as comments) are removed entirely. With blankStrings, the
// contents of normal quoted strings are also blanked, so keywords hidden in
// a string literal cannot pass a Data Structures logic check.
export function stripComments(code: string, blankStrings = false): string {
  let out = "";
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    const next = code[i + 1] || "";
    // Triple-quoted string/docstring: drop the whole block.
    if ((c === '"' || c === "'") && code.slice(i, i + 3) === c.repeat(3)) {
      const end = code.indexOf(c.repeat(3), i + 3);
      const stop = end === -1 ? n : end + 3;
      for (let j = i; j < stop; j++) out += code[j] === "\n" ? "\n" : " ";
      i = stop;
      continue;
    }
    // Quoted string: copy it (or blank its contents), honouring escapes and
    // SQL's doubled single quote ('').
    if (c === '"' || c === "'" || c === "`") {
      out += c;
      i++;
      while (i < n && code[i] !== c && code[i] !== "\n") {
        if (code[i] === "\\" && c !== "'" && i + 1 < n) {
          out += blankStrings ? "  " : code.slice(i, i + 2);
          i += 2;
          continue;
        }
        if (c === "'" && code[i] === "'" && code[i + 1] === "'") {
          out += blankStrings ? "  " : "''";
          i += 2;
          continue;
        }
        out += blankStrings ? " " : code[i];
        i++;
      }
      if (i < n && code[i] === c) { out += c; i++; }
      continue;
    }
    // Block comment /* ... */
    if (c === "/" && next === "*") {
      const end = code.indexOf("*/", i + 2);
      const stop = end === -1 ? n : end + 2;
      for (let j = i; j < stop; j++) out += code[j] === "\n" ? "\n" : " ";
      i = stop;
      continue;
    }
    // Python floor division (mid = (low + high) // 2) is not a // comment.
    if (c === "/" && next === "/" && /^\s*\d+\s*(?:$|[\n)\];,+\-*/%<>=])/.test(code.slice(i + 2))) {
      out += "//";
      i += 2;
      continue;
    }
    // Line comments: //, #, --  (skip to end of line, keep the newline)
    if ((c === "/" && next === "/") || c === "#" || (c === "-" && next === "-")) {
      while (i < n && code[i] !== "\n") { out += " "; i++; }
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const lower = (s: string) => s.toLowerCase();
const has = (text: string, re: RegExp) => re.test(text);

// ---------------------------------------------------------------------------
// Stack / queue simulation (no code execution — we only track numbers)
// ---------------------------------------------------------------------------
interface SimValue { value: number; fromPop: boolean }

export function simulateContainer(code: string, kind: "stack" | "queue") {
  const containers = new Map<string, number[]>();
  const vars = new Map<string, SimValue>();
  const pushes: number[] = [];
  let popCount = 0;
  let printCount = 0;
  const prints: SimValue[] = [];
  let emptyPop = false;

  const container = (name: string) => {
    const key = name.toLowerCase();
    if (!containers.has(key)) containers.set(key, []);
    return containers.get(key)!;
  };
  const resolve = (raw: string): number | null => {
    const t = raw.trim();
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if (/^[a-zA-Z_]\w*$/.test(t)) {
      const v = vars.get(t.toLowerCase());
      return v ? v.value : null;
    }
    return null;
  };
  const doPush = (name: string, rawArg: string) => {
    const v = resolve(rawArg);
    if (v === null) return;
    container(name).push(v);
    pushes.push(v);
  };
  const doPop = (name: string): SimValue | null => {
    const box = container(name);
    popCount++;
    if (!box.length) { emptyPop = true; return null; }
    const value = kind === "stack" ? box.pop()! : box.shift()!;
    return { value, fromPop: true };
  };

  const pushMethods = kind === "stack" ? "push|append|add" : "enqueue|append|offer|add|push";
  const popCall = kind === "stack"
    ? /([a-zA-Z_]\w*)\s*\.\s*pop\s*\(\s*(?:-1)?\s*\)/
    : /([a-zA-Z_]\w*)\s*\.\s*(?:popleft|dequeue|poll|remove)\s*\(\s*\)|([a-zA-Z_]\w*)\s*\.\s*pop\s*\(\s*0\s*\)/;
  const standalonePop = kind === "stack"
    ? /(?<![\w.])(?:pop)\s*\(\s*([a-zA-Z_]\w*)?\s*\)/
    : /(?<![\w.])(?:dequeue|popleft|poll)\s*\(\s*([a-zA-Z_]\w*)?\s*\)/;

  // Work statement by statement, in the order the student wrote them.
  const statements = code.split(/[;\n{}]/);
  for (const rawStmt of statements) {
    const stmt = rawStmt.trim();
    if (!stmt) continue;

    // Container creation: stack = [] / queue = [5, 7] / s = new Stack<>()
    let m = stmt.match(/(?:^|\s)([a-zA-Z_]\w*)\s*=\s*(?:\[\s*([-\d\s,]*)\]|(?:deque|list|arraylist|linkedlist|arraydeque)\s*\(\s*\[?\s*([-\d\s,]*)\]?\s*\)|new\s+\w+(?:<[^>]*>)?\s*\(\s*\))/i);
    if (m && !/\.\s*(push|append|pop|enqueue|dequeue)/i.test(stmt)) {
      const seed = (m[2] ?? m[3] ?? "").split(",").map((x) => x.trim()).filter(Boolean).map(Number);
      containers.set(m[1].toLowerCase(), seed.filter((x) => Number.isFinite(x)));
      continue;
    }

    // Print statement (print / printf / cout / println / console.log)
    if (/\b(print|println|printf|cout|console\s*\.\s*log|system\s*\.\s*out)/i.test(stmt)) {
      printCount++;
      const popInPrint = stmt.match(popCall) || stmt.match(standalonePop);
      if (popInPrint) {
        const name = popInPrint[1] || popInPrint[2] || (kind === "stack" ? "stack" : "queue");
        const popped = doPop(name);
        if (popped) prints.push(popped);
        continue;
      }
      // printf("%d", item) / cout << item / print(item) / print(20)
      const args = stmt.replace(/^.*?\b(?:print|println|printf|log)\s*\(/i, "")
        .replace(/\)\s*$/, "");
      const coutArg = stmt.match(/<<\s*([^<]+)$/);
      const candidates = (coutArg ? [coutArg[1]] : args.split(",")).map((x) => x.trim());
      let recorded = false;
      for (const cand of candidates) {
        // Peek (stack[-1] / queue[0]) shows a value but does not pop it.
        const peek = cand.match(/^([a-zA-Z_]\w*)\s*\[\s*(-?\d+)\s*\]$/);
        if (peek) {
          const box = container(peek[1]);
          const idx = Number(peek[2]) < 0 ? box.length + Number(peek[2]) : Number(peek[2]);
          if (box[idx] !== undefined) { prints.push({ value: box[idx], fromPop: false }); recorded = true; }
          continue;
        }
        if (/^-?\d+(\.\d+)?$/.test(cand)) {
          prints.push({ value: Number(cand), fromPop: false });
          recorded = true;
        } else if (/^[a-zA-Z_]\w*$/.test(cand)) {
          const v = vars.get(cand.toLowerCase());
          if (v) { prints.push({ ...v }); recorded = true; }
        }
      }
      if (!recorded) prints.push({ value: NaN, fromPop: false });
      continue;
    }

    // Pop, optionally assigned: item = stack.pop() / x = queue.popleft()
    const popMatch = stmt.match(popCall) || stmt.match(standalonePop);
    if (popMatch && !new RegExp(`\\.\\s*(?:${pushMethods})\\s*\\(`, "i").test(stmt)) {
      const name = popMatch[1] || popMatch[2] || (kind === "stack" ? "stack" : "queue");
      const popped = doPop(name);
      const assign = stmt.match(/(?:^|\s)([a-zA-Z_]\w*)\s*=(?!=)/);
      if (assign && popped) vars.set(assign[1].toLowerCase(), popped);
      continue;
    }

    // Push: stack.append(10) / queue.enqueue(5) / push(stack, 10) / push(10)
    m = stmt.match(new RegExp(`([a-zA-Z_]\\w*)\\s*\\.\\s*(?:${pushMethods})\\s*\\(\\s*([^)]*?)\\)`, "i"));
    if (m) { doPush(m[1], m[2]); continue; }
    m = stmt.match(kind === "stack"
      ? /(?<![\w.])push\s*\(\s*(?:([a-zA-Z_]\w*)\s*,\s*)?([^)]*?)\)/i
      : /(?<![\w.])(?:enqueue|offer)\s*\(\s*(?:([a-zA-Z_]\w*)\s*,\s*)?([^)]*?)\)/i);
    if (m) { doPush(m[1] || (kind === "stack" ? "stack" : "queue"), m[2]); continue; }
    // Array style: stack[++top] = 10 / queue[rear] = 5
    m = stmt.match(/([a-zA-Z_]\w*)\s*\[[^\]]*\]\s*=\s*(-?\d+(?:\.\d+)?|[a-zA-Z_]\w*)\s*$/);
    if (m && resolve(m[2]) !== null) { doPush(m[1], m[2]); continue; }

    // Plain numeric assignment / copy: x = 10 / int x = 10 / y = item
    m = stmt.match(/(?:^|\s)([a-zA-Z_]\w*)\s*=(?!=)\s*(-?\d+(?:\.\d+)?|[a-zA-Z_]\w*)\s*$/);
    if (m) {
      const name = m[1].toLowerCase();
      if (/^-?\d/.test(m[2])) vars.set(name, { value: Number(m[2]), fromPop: false });
      else {
        const src = vars.get(m[2].toLowerCase());
        if (src) vars.set(name, { ...src });
      }
    }
  }

  const fromPopPrint = [...prints].reverse().find((p) => p.fromPop);
  const lastPrint = [...prints].reverse().find((p) => Number.isFinite(p.value));
  const shown = fromPopPrint || lastPrint;
  return {
    pushes,
    popCount,
    printCount,
    emptyPop,
    output: shown ? String(shown.value) : "no output",
    outputValue: shown ? shown.value : null,
    outputFromPop: !!fromPopPrint,
  };
}

function checkContainerChallenge(ch: any, code: string): CodeCheckResult {
  const kind = ch.id === "ds-stack" ? "stack" : "queue";
  const wantPushes = kind === "stack" ? [10, 20] : [5, 7];
  const expectedValue = kind === "stack" ? 20 : 5;
  const pushWord = kind === "stack" ? "push" : "enqueue";
  const popWord = kind === "stack" ? "pop" : "dequeue";
  const sim = simulateContainer(code, kind);

  // The two task values must be pushed in order (extra pushes are allowed).
  let stage = 0;
  for (const v of sim.pushes) if (v === wantPushes[stage]) stage++;
  const pushesOk = stage === wantPushes.length;

  const outputOk = sim.outputFromPop && sim.outputValue === expectedValue;
  let outputLabel: string;
  if (outputOk) outputLabel = `output is ${expectedValue} (your code prints ${sim.output})`;
  else if (sim.outputValue === expectedValue && !sim.outputFromPop)
    outputLabel = `output is ${expectedValue} from the ${popWord} item (your code prints ${sim.output}, but not from ${popWord} — print the ${popWord} item)`;
  else if (sim.emptyPop && sim.outputValue === null)
    outputLabel = `output is ${expectedValue} (your code prints nothing — ${popWord} from an empty ${kind})`;
  else outputLabel = `output is ${expectedValue} (your code prints ${sim.output})`;

  const checks: CodeCheck[] = [
    { label: `${pushWord} ${wantPushes[0]}, then ${pushWord} ${wantPushes[1]}`, ok: pushesOk },
    { label: `${popWord} step`, ok: sim.popCount > 0 },
    { label: "print output", ok: sim.printCount > 0 },
    { label: outputLabel, ok: outputOk },
  ];
  return { checks, passed: checks.every((c) => c.ok), output: sim.output };
}

// ---------------------------------------------------------------------------
// Other Data Structures challenges: exact task values / logic
// ---------------------------------------------------------------------------
function resultCheck(expected: string, ok: boolean): CodeCheck {
  return {
    label: ok
      ? `result is ${expected} (your result matches)`
      : `result is ${expected} (your result does not match task values)`,
    ok,
  };
}
const finish = (ch: any, checks: CodeCheck[], resultOk: boolean): CodeCheckResult => {
  const all = [...checks, resultCheck(ch.expected, resultOk)];
  return {
    checks: all,
    passed: all.every((c) => c.ok),
    output: resultOk ? ch.expected : "result does not match task values",
  };
};

function checkDs(ch: any, rawCode: string): CodeCheckResult {
  const code = lower(stripComments(rawCode, true));
  switch (ch.id) {
    case "ds-linked": {
      const nodeDef = has(code, /\b(class|struct)\s+node\b/);
      const dataField = has(code, /\bdata\b/);
      const badData = has(code, /\bdata\s*=\s*(?!10\b)\d/);
      const data10 = !badData && (has(code, /\bdata\s*[:=]\s*10\b/) || has(code, /\bnode\s*\(\s*10\b/));
      const nextField = has(code, /\bnext\s*(=|:|;)/) || has(code, /\bnode\s*\*?\s+next\b/);
      const nextNull = has(code, /\bnext\s*=\s*(null|none|nullptr|nil)\b/) ||
        has(code, /\bnode\s*\(\s*10\s*,\s*(null|none|nullptr|nil)\b/);
      return finish(ch, [
        { label: "Node class/struct defined", ok: nodeDef },
        { label: "data field with value 10", ok: dataField && data10 },
        { label: "next pointer field", ok: nextField },
        { label: "next = null/None (end of list)", ok: nextNull },
      ], data10 && nextNull);
    }
    case "ds-binary": {
      const loop = has(code, /\b(while|for)\b/);
      const mid = has(code, /\bmid\s*=\s*\(?\s*(low|left|l)\s*\+\s*(high|right|r)\s*\)?\s*(?:\/\/|\/)\s*2\b/) ||
        has(code, /\bmid\s*=\s*(low|left|l)\s*\+\s*\(\s*(high|right|r)\s*-\s*(low|left|l)\s*\)\s*(?:\/\/|\/)\s*2\b/) ||
        has(code, /\bmid\s*=\s*\(?\s*(low|left|l)\s*\+\s*(high|right|r)\s*\)?\s*>>\s*1\b/);
      const compare = has(code, /\b(arr|a|array|nums)\s*\[\s*mid\s*\]\s*(==|<=|>=|<|>)/) ||
        has(code, /\b(target|key|x|value|item)\s*(==|<=|>=|<|>)\s*(arr|a|array|nums)\s*\[\s*mid\s*\]/);
      const goRight = has(code, /\b(low|left|l)\s*=\s*mid\s*\+\s*1\b/);
      const goLeft = has(code, /\b(high|right|r)\s*=\s*mid\s*-\s*1\b/);
      const found = has(code, /\breturn\s+mid\b/) || has(code, /\bprint\w*\s*\([^)]*\bmid\b/) || has(code, /\bfound\b/);
      const notFound = has(code, /\breturn\s+-1\b/) || has(code, /\bprint\w*\s*\(\s*-1\s*\)/) || has(code, /=\s*-1\b/);
      const logicOk = mid && compare && goRight && goLeft && found && notFound;
      return finish(ch, [
        { label: "loop while low <= high", ok: loop },
        { label: "mid = (low + high) / 2", ok: mid },
        { label: "compare arr[mid] with target", ok: compare },
        { label: "target bigger: low = mid + 1", ok: goRight },
        { label: "target smaller: high = mid - 1", ok: goLeft },
        { label: "return found index (mid), and -1 if not found", ok: found && notFound },
      ], logicOk);
    }
    case "ds-bst": {
      const rootNull = has(code, /\broot\s*(==|is)\s*(null|none|nullptr|nil)\b/) ||
        has(code, /\bif\s*\(\s*!\s*root\s*\)/) || has(code, /\bif\s+not\s+root\b/);
      const compareLeft = has(code, /\b(value|val|key|data|x)\s*<\s*root(\s*\.\s*(data|val|key|value))?\b/);
      const goLeft = has(code, /\bleft\b/) && has(code, /(root\s*\.\s*left\s*=|insert\s*\([^)]*\bleft\b|return\s+insert\s*\([^)]*\bleft\b)/);
      const elseOrGreater = has(code, /\belse\b/) || has(code, /\b(value|val|key|data|x)\s*>\s*root\b/);
      const goRight = elseOrGreater && has(code, /\bright\b/) &&
        has(code, /(root\s*\.\s*right\s*=|insert\s*\([^)]*\bright\b|return\s+insert\s*\([^)]*\bright\b)/);
      const insertNode = has(code, /\breturn\s+(new\s+)?node\s*\(/) || has(code, /\breturn\s+root\b/) ||
        has(code, /=\s*(new\s+)?node\s*\(\s*(value|val|key|data|x)\b/);
      const logicOk = rootNull && compareLeft && goLeft && goRight && insertNode;
      return finish(ch, [
        { label: "root null check (empty place found)", ok: rootNull },
        { label: "compare value < root", ok: compareLeft },
        { label: "smaller value goes left", ok: goLeft },
        { label: "else bigger value goes right", ok: goRight },
        { label: "insert / return the new node", ok: insertNode },
      ], logicOk);
    }
    case "ds-hash": {
      const indexMatch = code.match(/\b(index|idx|i|h|pos)\s*=\s*[^;\n]*\b(key|hash\s*\([^)]*\))\s*%\s*(size|table_size|tablesize|capacity|n|len\s*\([^)]*\))/);
      const indexOk = !!indexMatch;
      const indexVar = indexMatch ? indexMatch[1] : "index";
      const store = has(code, new RegExp(`\\[\\s*${indexVar}\\s*\\]\\s*(=|\\.\\s*(append|add|push)\\s*\\()`)) ||
        has(code, /\[\s*(index|idx)\s*\]\s*(=|\.\s*(append|add|push)\s*\()/);
      const collision = has(code, /\b(collision|chain|chaining|probe|probing|occupied)\b/) ||
        has(code, /\[\s*(index|idx)\s*\]\s*\.\s*(append|add|push)\s*\(/) ||
        has(code, new RegExp(`\\b${indexVar}\\s*=\\s*\\(?\\s*${indexVar}\\s*\\+\\s*1\\s*\\)?\\s*%`)) ||
        has(code, /\bif\b[^;\n]*\[\s*(index|idx)\s*\]\s*(is\s+not\s+none|!=\s*(null|none)|==\s*(null|none))/);
      const logicOk = indexOk && store && collision;
      return finish(ch, [
        { label: "index = key % size", ok: indexOk },
        { label: "store value at table[index]", ok: store },
        { label: "collision handling (chaining / probing)", ok: collision },
      ], logicOk);
    }
    default:
      return finish(ch, [], false);
  }
}

// ---------------------------------------------------------------------------
// SQL challenges: exact task values
// ---------------------------------------------------------------------------
function checkSql(ch: any, rawCode: string): CodeCheckResult {
  const sql = lower(stripComments(rawCode)).replace(/\s+/g, " ");
  const selectList = (sql.match(/\bselect\b(.*?)\bfrom\b/) || [])[1] || "";
  switch (ch.id) {
    case "sql-create": {
      const create = has(sql, /\bcreate table\s+(if not exists\s+)?students\b/);
      const idInt = has(sql, /\bid\s+(int|integer)\b/);
      const idPk = has(sql, /\bid\s+(int|integer)\b[^,)]*\bprimary key\b/) ||
        has(sql, /\bprimary key\s*\(\s*id\s*\)/);
      const nameVarchar = has(sql, /\bname\s+varchar\s*(\(\s*\d+\s*\))?/);
      const marksInt = has(sql, /\bmarks\s+(int|integer)\b/);
      return finish(ch, [
        { label: "CREATE TABLE students", ok: create },
        { label: "id INT PRIMARY KEY", ok: idInt && idPk },
        { label: "name VARCHAR", ok: nameVarchar },
        { label: "marks INT", ok: marksInt },
      ], create && idInt && idPk && nameVarchar && marksInt);
    }
    case "sql-select": {
      const cols = /\bname\b/.test(selectList) && /\bmarks\b/.test(selectList);
      const from = has(sql, /\bfrom\s+students\b/);
      const where = has(sql, /\bwhere\b[^;]*\bmarks\s*>\s*80\b/);
      return finish(ch, [
        { label: "SELECT name, marks", ok: cols },
        { label: "FROM students", ok: from },
        { label: "WHERE marks > 80", ok: where },
      ], cols && from && where);
    }
    case "sql-join": {
      const studentName = has(selectList, /\b(students|s)\.name\b/) || /\bname\b/.test(selectList);
      const courseName = has(selectList, /\b(courses|c)\.(name|title)\b/) ||
        /\b(title|course_name)\b/.test(selectList) ||
        (selectList.match(/\bname\b/g) || []).length >= 2;
      const join = has(sql, /\bjoin\s+courses\b/);
      const on = has(sql, /\bon\b[^;]*\b\w+\.course_id\s*=\s*\w+\.id\b/) ||
        has(sql, /\bon\b[^;]*\b\w+\.id\s*=\s*\w+\.course_id\b/);
      return finish(ch, [
        { label: "SELECT student name and course name", ok: studentName && courseName },
        { label: "JOIN courses", ok: join },
        { label: "ON students.course_id = courses.id", ok: on },
      ], studentName && courseName && join && on);
    }
    case "sql-group": {
      const avg = has(sql, /\bavg\s*\(\s*marks\s*\)/);
      const from = has(sql, /\bfrom\s+students\b/);
      const group = has(sql, /\bgroup by\s+course_id\b/);
      return finish(ch, [
        { label: "AVG(marks)", ok: avg },
        { label: "FROM students", ok: from },
        { label: "GROUP BY course_id", ok: group },
      ], avg && from && group);
    }
    case "sql-insert": {
      const insert = has(sql, /\binsert into\s+students\b/);
      const values = has(sql, /\bvalues\s*\(\s*1\s*,\s*(['"])asha\1\s*,\s*90\s*\)/);
      return finish(ch, [
        { label: "INSERT INTO students", ok: insert },
        { label: "VALUES (1, 'Asha', 90) in this order", ok: values },
      ], insert && values);
    }
    case "sql-update": {
      const update = has(sql, /\bupdate\s+students\b/);
      const set = has(sql, /\bset\b[^;]*\bmarks\s*=\s*95\b/);
      const where = has(sql, /\bwhere\b[^;]*\bid\s*=\s*1\b/);
      return finish(ch, [
        { label: "UPDATE students", ok: update },
        { label: "SET marks = 95", ok: set },
        { label: "WHERE id = 1 (only this row changes)", ok: where },
      ], update && set && where);
    }
    default:
      return finish(ch, [], false);
  }
}

export function checkCodingChallenge(ch: any, code: string): CodeCheckResult {
  const text = String(code || "");
  if (ch.id === "ds-stack" || ch.id === "ds-queue")
    return checkContainerChallenge(ch, stripComments(text, true));
  if (String(ch.id).startsWith("sql-")) return checkSql(ch, text);
  if (String(ch.id).startsWith("ds-")) return checkDs(ch, text);
  // Unknown challenge: old pattern checks, but on comment-stripped code.
  const stripped = lower(stripComments(text, true));
  const checks = (ch.checks || []).map(([pattern, label]: any) => ({
    label, ok: new RegExp(pattern, "i").test(stripped),
  }));
  const passed = checks.length > 0 && checks.every((c: CodeCheck) => c.ok);
  return { checks, passed, output: passed ? ch.expected : "result does not match task values" };
}
