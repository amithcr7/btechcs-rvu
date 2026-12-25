// Required lab subjects only (user choice 2026-12-24): DS, DBMS, OS, Digital.
// Other subjects keep lessons/quizzes/references, but no labs/tutorials are shown.
// Titles live in content-parts/*.json (labs arrays); detail is generated here in simple English.
export const REQUIRED_LAB_SUBJECT_IDS = new Set(["data-structures", "dbms", "operating-systems", "digital-circuits"]);
export const LAB_XP = 30;
export { checkLabTerminal } from "./lab-check";
import { LAB_PROGRAMS_A } from "./lab-programs-a";
import { LAB_PROGRAMS_B } from "./lab-programs-b";
import { LAB_PROGRAMS_C } from "./lab-programs-c";
export const LAB_PROGRAMS: Record<string, any> = { ...LAB_PROGRAMS_A, ...LAB_PROGRAMS_B, ...LAB_PROGRAMS_C };

const GUIDES: Record<string, { steps: string[]; expected: string; viva: [string, string][] }> = {
  "linear-algebra": {
    steps: [
      "Write the given matrix / equations neatly. Say in one line what you must find.",
      "Do the method step by step. Write every row operation or formula you use.",
      "Solve one small example fully by hand. Check each step slowly.",
      "Verify your answer: put it back into the original equation / matrix and confirm it works.",
    ],
    expected: "Final matrix / value written clearly, with verification. Example output: solution values, rank, eigenvalues or decomposition shown step by step — no missing steps.",
    viva: [
      ["Why do we do this method?", "It makes a hard matrix problem simple, step by step, so we can find the solution or understand the matrix."],
      ["How do you check your answer?", "Put the answer back into the original equation. If both sides match, the answer is correct."],
    ],
  },
  "data-structures": {
    steps: [
      "Write the aim and choose the data structure. Draw a small diagram first.",
      "Write the program with a simple menu / test values. Add comments in simple words.",
      "Run with normal input, then edge cases: empty, one element, full / not found.",
      "Write time complexity in one line and note where this structure is used in real life.",
    ],
    expected: "Program runs and shows correct output for insert / delete / search / display (or the lab task). Example: elements printed in correct order, search found/not-found message shown.",
    viva: [
      ["Why choose this data structure?", "It makes the needed operation fast and simple. Choice depends on insert, delete and search needs."],
      ["What is the time complexity?", "Say Big-O for main operations, example O(1), O(log n) or O(n), and one reason why."],
    ],
  },
  dbms: {
    steps: [
      "Create a small sample database / collection with 5–10 rows or documents.",
      "Run the commands one by one. Screenshot or copy each command and result.",
      "Test one wrong / empty case also, example duplicate key or no matching row.",
      "Write what each command does in one simple line for your record and viva.",
    ],
    expected: "Commands run without error and result table / documents are shown. Example: rows inserted, updated, joined or grouped correctly with correct count.",
    viva: [
      ["What does this command do?", "Explain in simple words: what data it reads or changes, and what result comes."],
      ["Why use a database, not a file?", "Database gives fast search, safety, rules (constraints) and many users can use it together."],
    ],
  },
  "operating-systems": {
    steps: [
      "Open terminal / write the C program. Note the command or system call used.",
      "Run with small sample input first. Observe output slowly, line by line.",
      "Change input once (more processes / pages / requests) and compare output.",
      "Write conclusion: what OS concept you saw — scheduling, memory, file or process.",
    ],
    expected: "Correct terminal / program output shown. Example: process IDs printed, schedule order with waiting time, page faults counted, or disk head movement total shown.",
    viva: [
      ["Which OS concept is this?", "Name it simply — process, thread, scheduling, synchronization, paging or disk scheduling — and give one real-life example."],
      ["What happens if input becomes big?", "Output / waiting time / faults change. OS must manage CPU, memory and disk fairly for all programs."],
    ],
  },
  "digital-circuits": {
    steps: [
      "Write truth table / state table first. This is your expected answer.",
      "Draw circuit / write assembly program. Label inputs, outputs and IC / registers.",
      "Test every input combination (or sample values) and record actual output.",
      "Compare actual output with truth table. Fix wiring / code if any row differs.",
    ],
    expected: "Output matches truth table for all tested combinations. Example: sum/carry, selected output, count sequence 0–15, or display showing correct digit.",
    viva: [
      ["What is the truth table of this circuit?", "Show input-output table and explain one row in simple words."],
      ["Where is this used in real life?", "Example: adders in calculators/CPU, counters in clocks, MUX in data selection, flip-flops in memory."],
    ],
  },
  "entrepreneurial-mindset": {
    steps: [
      "Pick one real problem and one customer group. Write it in simple words.",
      "Collect small evidence: talk to people / check prices / note competitors.",
      "Fill the sheet / canvas / finance numbers. Keep numbers realistic, not guess-big.",
      "Present in 2 minutes: problem, solution, customer, money plan. Take feedback and improve one point.",
    ],
    expected: "Completed sheet / BMC / pitch ready to show, with customer, value proposition and simple finance numbers. Feedback point noted.",
    viva: [
      ["Who is your customer and what problem do you solve?", "Name one clear customer group and their one main problem, with evidence."],
      ["How will money come?", "Simple revenue idea: who pays, how much, and main costs. Numbers must look realistic."],
    ],
  },
  "engineering-explorations": {
    steps: ["Read the aim and note given sizes / object name.","Draw / model step by step: first light construction lines or basic CAD shapes, then final dark lines / features.","Check views, dimensions, layers or print settings (slicing, orientation, infill) as applicable.","Save/print output and write 3-line conclusion: what you made and one error you fixed."],
    expected: "Neat drawing / CAD model / printed part matching given sizes, with views or settings labelled and conclusion written.",
    viva: [["Front view and top view difference?","Front view shows height+width; top view shows width+depth."],["Why slicing settings matter in 3D printing?","Layer height, orientation and infill change strength, finish and print time."]],
  },
  "exploring-science": {
    steps: ["Note aim, apparatus (SEELab module / instrument) and least count where applicable.","Take readings carefully in a table; repeat 3 times and average.","Calculate result with formula and units; estimate error.","Write conclusion and one source of error with how to reduce it."],
    expected: "Reading table, calculation with units, result with error estimate and conclusion.",
    viva: [["Why repeat readings?","Averaging reduces random error."],["What is least count?","Smallest value the instrument can measure."]],
  },
  "constitution-ethics": {
    steps: ["Read the topic / case and underline key constitutional or ethical values.","Discuss in group: who is affected, which Articles/principles apply.","Prepare chart / short presentation with one real-life example.","Write conclusion in your own words; cite source if you used one."],
    expected: "Chart/presentation linking topic to Constitution/ethics with real example and clear conclusion.",
    viva: [["Which Article/value applies here?","Name the Article or ethical principle and explain in simple words."],["Why does this matter in daily life?","Give one practical example affecting citizens or workplace."]],
  },
  "yoga-wellbeing": {
    steps: ["Warm up gently; empty stomach preferred; stop if sharp pain or dizziness.","Practice the asana/breathing slowly with correct alignment and steady breath.","Hold/repeat as instructed; observe breath, balance and body sensation.","Relax in Shavasana and note effect on body and mind."],
    expected: "Safe practice with steady breathing, observation note on balance/flexibility/calmness.",
    viva: [["What benefit does this practice give?","Name physical and mental benefit in simple words."],["What precaution will you take?","Warm up, no forcing, modify/stop on pain, breathe normally."]],
  },
};

export function buildLabs(subjects: any[]) {
  return subjects.filter((s) => REQUIRED_LAB_SUBJECT_IDS.has(s.id)).flatMap((s) =>
    (s.labs || []).map((title: string, i: number) => {
      const g = GUIDES[s.id] || GUIDES["data-structures"];
      const kind = "Lab / Practical";
      const prog = LAB_PROGRAMS[`${s.id}:${i + 1}`] || {};
      const term = labTerminal(s.id, title, i);
      return {
        id: `${s.id}:${i + 1}`,
        subjectId: s.id,
        subjectName: s.name,
        code: s.code,
        icon: s.icon,
        number: i + 1,
        kind,
        title,
        aim: `To learn and practice “${title}” in simple steps, and be ready to explain it in viva.`,
        steps: g.steps,
        expected: g.expected,
        viva: [
          { q: `In simple words, what is “${title}”?`, a: `Explain the main idea of ${title} with one small example from your lab work.` },
          ...g.viva.map(([q, a]) => ({ q, a })),
        ],
        xp: LAB_XP,
        language: prog.language || "Worked format",
        algorithm: prog.algorithm || g.steps,
        program: prog.program || "",
        sampleInput: prog.sampleInput || "",
        sampleOutput: prog.sampleOutput || g.expected,
        explanation: prog.explanation || [],
        terminal: { ...term,
          task: term.task + " Full program is loaded in the compiler (right panel). Read it, then change or add at least 2 real code lines with your own test values/logic (comments, renaming and whitespace do not count), keep the task values correct, then Run / Check. Or delete it and write your own code. Steps AND output/values are checked; code is not run on a real server.",
          starter: prog.program || term.starter,
          expected: term.expected },
      };
    })
  );
}

// ---- In-lab terminal: steps AND output/values checked (code is NOT executed;
// see lab-check.ts). Terminal task/hint/expected below define each lab. ----
export type LabCheck = [string, string];
export interface LabTerminal { task: string; hint: string; starter: string; expected: string; checks: LabCheck[] }
const T = (task: string, hint: string, starter: string, expected: string, checks: LabCheck[]): LabTerminal =>
  ({ task, hint, starter, expected, checks });

const DS_TERMINALS: LabTerminal[] = [
  T("Write recursion: factorial(n) that calls itself, with base case n<=1 return 1. Print factorial(5).",
    "Base case stops recursion. Recursive case: return n * factorial(n-1).",
    "def factorial(n):\n    # base case here\n    # recursive call here\nprint(factorial(5))",
    "120",
    [["factorial\\s*\\(\\s*n\\s*-\\s*1\\s*\\)", "recursive call factorial(n-1)"], ["n\\s*<=\\s*1|n\\s*==\\s*0|n\\s*==\\s*1", "base case"], ["print|printf|cout", "print output"]]),
  T("List using arrays: create array/list, insert 10, 20, 30, delete one value, display all.",
    "Use list/array. Insert = append or arr[i]=value. Delete = remove/pop. Then loop and display.",
    "arr = []\n# insert values\n# delete one value\n# display",
    "10 30 (after deleting 20, example)",
    [["append|insert|arr\\s*\\[", "insert into array/list"], ["remove|delete|pop", "delete step"], ["print|printf|cout|display", "display output"]]),
  T("Stack using arrays: push 10, push 20, pop one, peek/print top.",
    "Stack is LIFO. Push adds on top, pop removes top, peek only sees top.",
    "stack = []\n# push 10 and 20\n# pop one\n# print top",
    "Popped 20, top is 10",
    [["push|append", "push step"], ["pop", "pop step"], ["peek|top|stack\\s*\\[\\s*-1\\s*\\]|print", "peek/print top"]]),
  T("Queue using arrays: enqueue 5, enqueue 7, dequeue one, print front.",
    "Queue is FIFO. Enqueue at back, dequeue from front.",
    "queue = []\n# enqueue 5 and 7\n# dequeue one\n# print front",
    "Dequeued 5, front is 7",
    [["enqueue|append|offer", "enqueue step"], ["dequeue|popleft|pop\\s*\\(\\s*0\\s*\\)|front\\+\\+", "dequeue step"], ["print|printf|cout|front", "print front"]]),
  T("Linked list: define Node with data and next, create head node 10, link second node 20, traverse and print.",
    "Node = data + next arrow. head.next = second node. Traverse with temp = temp.next.",
    "class Node:\n    # data and next\nhead = Node(10)\n# link second node\n# traverse and print",
    "10 -> 20 -> NULL",
    [["class node|struct node|node\\s*\\(", "Node definition"], ["\\.next\\s*=", "link next pointer"], ["while|for|traverse|temp", "traversal loop"], ["print|printf|cout", "print output"]]),
  T("Search: write linear search AND binary search idea. Binary search needs sorted array, mid, low, high.",
    "Linear: check one by one. Binary: check middle, go left or right. Write both names in code.",
    "# linear search function\n# binary search function with low, high\narr = [10, 20, 30, 40]\nprint(arr)",
    "Found index, or -1 if not found",
    [["linear", "linear search"], ["binary", "binary search"], ["mid", "mid calculation"], ["low", "low pointer"], ["high", "high pointer"]]),
  T("Insertion sort + hash table: sort array by insertion sort; hash insert with index = key % size, mention collision/linear probing.",
    "Insertion sort: take key, shift bigger elements right. Hash: index = key % size; if full, probe next slot.",
    "arr = [30, 10, 20]\n# insertion sort loop\n# hash: index from key\nprint(arr)",
    "Sorted: 10 20 30; value stored at hash index",
    [["insertion|key\\s*=\\s*arr", "insertion sort key step"], ["%\\s*size|%\\s*\\d+|mod", "hash index = key % size"], ["collision|probing|probe", "collision / linear probing"]]),
  T("BST: insert rule (left smaller, right bigger) and inorder traversal (left, root, right).",
    "Insert: compare with root. Inorder traversal prints sorted order.",
    "def insert(root, value):\n    # compare and go left/right\ndef inorder(root):\n    # left, print, right",
    "Inorder output is sorted order",
    [["left", "go/traverse left"], ["right", "go/traverse right"], ["inorder", "inorder traversal"], ["<|less|smaller", "compare smaller"]]),
  T("Case study: choose data structure for a real problem. Write problem, chosen structure, why, and time complexity.",
    "Example: undo button = stack. Ticket line = queue. Fast search = hash table. Justify with complexity.",
    "# Problem: \n# Chosen structure: \n# Why: \n# Complexity: ",
    "Clear choice with reason and Big-O complexity",
    [["problem", "real problem stated"], ["stack|queue|hash|tree|linked list|array|graph|heap", "data structure chosen"], ["o\\s*\\(", "time complexity Big-O"], ["because|why|reason|fast", "justification"]]),
];

const DBMS_TERMINALS: LabTerminal[] = [
  T("MongoDB CRUD: insertOne a student, find students, updateOne marks, deleteOne a student.",
    "MongoDB: db.students.insertOne({...}), find(), updateOne(), deleteOne().",
    "db.students.  // insert one student\n// find\n// update\n// delete",
    "Student inserted, found, updated, deleted",
    [["insertone|insertmany", "insertOne"], ["\\.find\\s*\\(", "find()"], ["updateone|updatemany", "updateOne"], ["deleteone|deletemany", "deleteOne"]]),
  T("Aggregation + indexing: $group orders by customer with $sum total, and createIndex on customer_id.",
    "Aggregate pipeline: $group with _id and $sum. Index: createIndex({customer_id:1}).",
    "db.orders.aggregate([\n  // group stage here\n])\n// create index here",
    "One row per customer with total amount; index created",
    [["aggregate", "aggregate()"], ["\\$group", "$group stage"], ["\\$sum|\\$avg|\\$count", "$sum/$avg accumulator"], ["createindex", "createIndex"]]),
  T("SQL DDL: CREATE TABLE students (id, name, marks), then ALTER TABLE add column, then DROP a test table.",
    "DDL changes structure: CREATE, ALTER, DROP.",
    "CREATE TABLE students (\n  -- columns\n);\n-- alter table\n-- drop test table",
    "Table created, column added, test table dropped",
    [["create table", "CREATE TABLE"], ["primary key", "PRIMARY KEY"], ["alter table", "ALTER TABLE"], ["drop table", "DROP TABLE"]]),
  T("SQL DML: INSERT a student, UPDATE marks with WHERE, DELETE a row with WHERE, SELECT all.",
    "DML changes data: INSERT, UPDATE, DELETE, SELECT. Always WHERE in update/delete.",
    "INSERT INTO students VALUES (...);\n-- update with where\n-- delete with where\n-- select",
    "1 row inserted, updated, deleted; remaining rows shown",
    [["insert into", "INSERT INTO"], ["update", "UPDATE"], ["delete from", "DELETE FROM"], ["select", "SELECT"], ["where", "WHERE safety"]]),
  T("SQL functions: use COUNT, AVG, UPPER and a date function (NOW/CURRENT_DATE) in SELECT queries.",
    "Aggregate: COUNT/AVG/SUM. Character: UPPER/LOWER. Date: NOW().",
    "SELECT COUNT(*) FROM students;\n-- average marks\n-- upper name\n-- today date",
    "Count, average, upper-case names, current date shown",
    [["count\\s*\\(", "COUNT()"], ["avg\\s*\\(", "AVG()"], ["upper\\s*\\(|lower\\s*\\(", "UPPER/LOWER()"], ["now\\s*\\(|current_date|sysdate|curdate", "date function"]]),
  T("SQL operators + set operations: SELECT with AND/OR or BETWEEN/IN, plus UNION of two selects.",
    "Operators filter rows. UNION combines two SELECT results (same columns).",
    "SELECT * FROM students WHERE marks BETWEEN 60 AND 90;\n-- union query here",
    "Filtered rows, then combined result without duplicates",
    [["where", "WHERE filter"], ["between|\\bin\\b|like|and|or", "operator used"], ["union|intersect|except", "set operation UNION/INTERSECT/EXCEPT"]]),
  T("Joins: INNER JOIN students with courses, and LEFT JOIN to show students without course also.",
    "JOIN ... ON students.course_id = courses.id. LEFT JOIN keeps all left rows.",
    "SELECT s.name, c.title FROM students s\n-- join courses on matching id\n-- left join version",
    "Student with course rows; left join shows NULL course where none",
    [["join", "JOIN"], ["\\bon\\b", "ON condition"], ["course_id", "course_id match"], ["left join|left outer", "LEFT JOIN"]]),
  T("GROUP BY + HAVING + ORDER BY: average marks per course, HAVING avg > 70, ORDER BY average. Add CREATE INDEX.",
    "GROUP BY makes groups, HAVING filters groups, ORDER BY sorts result.",
    "SELECT course_id, AVG(marks) AS avg_marks FROM students\n-- group, having, order\n-- create index",
    "Courses with average above 70, sorted; index created",
    [["group by", "GROUP BY"], ["having", "HAVING"], ["order by", "ORDER BY"], ["create index", "CREATE INDEX"]]),
  T("Backup and recovery: write backup command (mysqldump/pg_dump) and restore command, note one recovery step.",
    "Backup saves copy. Restore loads it back. Example: mysqldump -u root -p db > backup.sql",
    "# backup command here\n# restore command here\n# recovery note:",
    "Backup file created; database restored from backup",
    [["mysqldump|pg_dump|backup", "backup command"], ["restore|mysql\\s+.*<|psql\\s+.*<|source", "restore command"], ["\\.sql", ".sql backup file"]]),
  T("Users and admin: CREATE USER, GRANT SELECT permission, REVOKE one permission.",
    "Admin: CREATE USER 'name'@'localhost' IDENTIFIED BY '...'; GRANT SELECT ON db.* TO user;",
    "-- create user\n-- grant select\n-- revoke",
    "User created with SELECT permission; revoked permission removed",
    [["create user", "CREATE USER"], ["grant", "GRANT permission"], ["revoke", "REVOKE permission"]]),
  T("AI tools for DBMS: name one AI tool (AI2SQL/Chat2DB/Copilot/SQLBolt), write prompt you gave, SQL it generated, and your check.",
    "Tool helps write SQL, but you must verify table/column names and WHERE condition yourself.",
    "# Tool: \n# Prompt: \n# Generated SQL: SELECT ...\n# My check: ",
    "Generated SQL verified correct for your schema",
    [["ai2sql|chat2db|copilot|sqlbolt|dbdiagram|chatgpt|gemini", "AI tool named"], ["prompt", "prompt written"], ["select|create table|insert", "generated SQL shown"], ["check|verify|verified|correct", "your verification"]]),
];

const OS_TERMINALS: LabTerminal[] = [
  T("Linux commands: pwd, ls -l, mkdir lab, cd lab, touch file.txt, cat file, ps, whoami. Type commands one per line.",
    "pwd = where am I. ls = list. mkdir = make folder. ps = processes.",
    "pwd\n# list files long format\n# make folder and go inside",
    "Current path, file list, folder created, process list shown",
    [["\\bpwd\\b", "pwd"], ["\\bls\\b", "ls"], ["\\bmkdir\\b", "mkdir"], ["\\bcd\\b", "cd"], ["\\bps\\b|whoami|cat\\b|touch\\b", "ps/whoami/cat/touch"]]),
  T("Shell programming: write script with read name, if condition, for loop printing 1 to 5, echo output.",
    "Start #!/bin/bash. read takes input. for i in 1 2 3 4 5; do echo $i; done",
    "#!/bin/bash\nread name\n# if condition\n# for loop 1 to 5",
    "Hello message and numbers 1 2 3 4 5 printed",
    [["#!.*bash|#!/bin/sh", "shebang line"], ["\\bread\\b", "read input"], ["\\bif\\b", "if condition"], ["\\bfor\\b|\\bwhile\\b", "loop"], ["echo", "echo output"]]),
  T("CPU scheduling: FCFS waiting time for processes P1=5, P2=3, P3=8 burst. Write order, waiting times, average waiting time calculation in code/steps.",
    "FCFS order P1,P2,P3. Waiting: P1=0, P2=5, P3=8. Average = (0+5+8)/3.",
    "# burst = [5, 3, 8]\n# waiting time calculation\n# average waiting time",
    "Waiting 0, 5, 8; average waiting time 4.33",
    [["fcfs|first come|burst", "FCFS/burst times"], ["waiting", "waiting time"], ["average|avg|\\/\\s*3", "average calculation"], ["4\\.33|13\\s*\\/\\s*3|0.*5.*8", "correct values 0,5,8 / avg 4.33"]]),
  T("fork(): C program creating child process, print parent and child PID using getpid(), parent waits with wait().",
    "pid = fork(); if pid==0 child, else parent. Include unistd.h.",
    "#include <stdio.h>\n#include <unistd.h>\nint main(){\n  // fork here\n  return 0;\n}",
    "Parent PID and Child PID printed (different numbers)",
    [["fork\\s*\\(", "fork() call"], ["getpid", "getpid()"], ["pid\\s*==\\s*0|pid\\s*<\\s*0|else", "child/parent branch"], ["wait\\s*\\(", "wait() in parent"]]),
  T("POSIX threads: pthread_create a thread running a function that prints message, pthread_join to wait.",
    "Include pthread.h. pthread_create(&t, NULL, func, NULL); pthread_join(t, NULL);",
    "#include <pthread.h>\n#include <stdio.h>\n// thread function\nint main(){\n  // create and join\n}",
    "Thread message printed, main waits and ends cleanly",
    [["pthread_create", "pthread_create"], ["pthread_join", "pthread_join"], ["void\\s*\\*|thread.*function|func", "thread function"], ["printf|print", "print message"]]),
  T("IPC pipe(): create pipe, fork, parent writes message, child reads and prints it.",
    "int fd[2]; pipe(fd); write(fd[1], msg, ...); read(fd[0], buf, ...);",
    "#include <unistd.h>\nint main(){\n  int fd[2];\n  // pipe, fork, write, read\n}",
    "Child prints message sent by parent through pipe",
    [["pipe\\s*\\(", "pipe() call"], ["fork\\s*\\(", "fork()"], ["write\\s*\\(", "write() to pipe"], ["read\\s*\\(", "read() from pipe"]]),
  T("Synchronization: mutex lock/unlock around shared counter increment in threads (or semaphore wait/signal).",
    "pthread_mutex_lock(&mutex); counter++; pthread_mutex_unlock(&mutex); Only one thread inside at a time.",
    "#include <pthread.h>\nint counter = 0;\n// lock, increment, unlock",
    "Final counter correct, no race condition",
    [["mutex_lock|sem_wait|wait\\s*\\(\\s*&?s", "lock / semaphore wait"], ["counter\\s*\\+\\+|counter\\s*\\+=", "shared counter increment"], ["mutex_unlock|sem_post|signal\\s*\\(", "unlock / semaphore signal"]]),
  T("Banker's Algorithm: write Allocation, Max, Need = Max - Allocation, Available, and safe sequence check steps.",
    "Need[i] = Max[i] - Allocation[i]. Process can run if Need <= Available, then Available += Allocation.",
    "# Allocation, Max matrices\n# Need = Max - Allocation\n# Available and safe sequence",
    "Safe sequence found (or unsafe state declared) with Need matrix",
    [["allocation", "Allocation matrix"], ["max", "Max matrix"], ["need", "Need = Max - Allocation"], ["available", "Available vector"], ["safe", "safe sequence check"]]),
  T("Page replacement: reference string 7,0,1,2,0,3 with 3 frames. Write FIFO page faults count and frames step by step (or LRU).",
    "FIFO replaces oldest page. Count fault when page not in frames. Simulate slowly.",
    "# pages = [7,0,1,2,0,3], frames = 3\n# FIFO simulation steps\n# total page faults:",
    "Page faults counted with frame contents each step (FIFO: 5 faults for this string*)",
    [["fifo|lru|optimal", "algorithm named"], ["page fault|faults", "page faults counted"], ["frame", "frames shown"], ["7.*0.*1.*2|reference", "reference string used"]]),
  T("Disk scheduling: requests 98,183,37,122,14,124,65,67 head at 53. Write FCFS total head movement, and SSTF or SCAN idea.",
    "FCFS movement = sum of |next - current| for each request in order.",
    "# requests = [98,183,37,122,14,124,65,67], head = 53\n# FCFS movement calculation\n# SSTF/SCAN note",
    "FCFS total head movement calculated step by step",
    [["fcfs", "FCFS"], ["head", "head position"], ["movement|seek|distance|abs", "head movement calculation"], ["sstf|scan", "SSTF or SCAN compared"]]),
  T("Mini OS simulator: plan modules for scheduling, memory (paging) and disk scheduling. Write menu, one function per module, sample input/output.",
    "Three modules, one menu. Reuse FCFS/RR, FIFO paging, FCFS disk code from earlier labs.",
    "# Mini OS Simulator menu\n# 1 Scheduling  2 Memory  3 Disk\n# functions here",
    "Menu simulator runs all three modules with sample output",
    [["schedul", "scheduling module"], ["memory|paging|page", "memory/paging module"], ["disk", "disk module"], ["menu|choice|switch|if", "menu / choice handling"]]),
];

function genericTerminal(subjectId: string, title: string): LabTerminal {
  const t = title;
  switch (subjectId) {
    case "linear-algebra":
      return T(`Python-style practice for “${t}”: create matrix A as list/array, apply the method (solve/det/rank/eigen/inverse as suitable), print result and verify.`,
        "Use numpy style words: np.array, np.linalg.solve/det/rank/eig/inv. Or write row steps clearly. End with print.",
        "import numpy as np\nA = np.array([[2,1],[1,3]])\n# apply method for this tutorial\n# print and verify result",
        "Correct matrix/result printed, verification matches original",
        [["array|matrix|\\[\\[", "matrix created"], ["solve|det|rank|eig|inv|lstsq|qr|svd|gauss|row|transpose|dot|norm", "method applied"], ["print", "print result"], ["verify|check|substitut|a\\s*@|a\\.dot|np\\.dot", "verification step"]]);
    case "digital-circuits":
      return T(`Guided terminal for “${t}”: write truth/state table rows (inputs -> output), test all combinations, write conclusion.`,
        "Example rows: 00 -> 0, 01 -> 1, 10 -> 1, 11 -> 0 (XOR). Write your circuit rows, then conclusion line.",
        "# Truth table: inputs -> output\n# 00 -> \n# 01 -> \n# 10 -> \n# 11 -> \n# Conclusion: ",
        "Output matches truth table for all combinations",
        [["00|000", "first input combination"], ["01|001", "second combination"], ["10|010|11|111", "more combinations"], ["conclusion|output matches|verified", "conclusion written"]]);
    case "entrepreneurial-mindset":
      return T(`Guided terminal for “${t}”: write customer, problem, value proposition, and money numbers (price, cost, revenue).`,
        "One clear customer + one problem. Money: price per unit, cost, expected customers. Keep numbers realistic.",
        "# Customer: \n# Problem: \n# Value proposition: \n# Price / cost / revenue: ",
        "Completed canvas/sheet with customer, value and finance numbers",
        [["customer", "customer named"], ["problem|pain|need", "problem stated"], ["value|solution|benefit", "value proposition"], ["price|cost|revenue|rs|₹|\\d+", "money numbers"]]);
    case "engineering-explorations":
      return T(`Guided terminal for “${t}”: write object, views/model steps, dimensions or print settings, and conclusion.`,
        "Note front/top view or CAD steps. Dimensions in mm. For printing: layer height, infill, orientation.",
        "# Object: \n# Views / model steps: \n# Dimensions / settings: \n# Conclusion: ",
        "Drawing/model/print matches sizes, conclusion written",
        [["view|model|drawing|cad|print|projection", "view/model step"], ["dimension|mm|scale|infill|layer|orientation", "dimensions/settings"], ["conclusion|completed|output", "conclusion"]]);
    case "exploring-science":
      return T(`Guided terminal for “${t}”: write readings table, average, formula calculation with units, error and conclusion.`,
        "Repeat readings 3 times, average them. Formula + units compulsory. Note one error source.",
        "# Readings: \n# Average: \n# Formula and calculation: \n# Error and conclusion: ",
        "Result with units, error estimate and conclusion",
        [["reading|observation", "readings noted"], ["average|mean", "average calculated"], ["formula|=|result", "formula/result"], ["error|conclusion", "error/conclusion"]]);
    case "constitution-ethics":
      return T(`Guided terminal for “${t}”: write Article/right/duty involved, one real-life example/case, your conclusion.`,
        "Name Article or ethical principle. Example must be real-life. Conclusion in your own words.",
        "# Article / right / duty: \n# Real-life example: \n# Conclusion: ",
        "Topic linked to Constitution/ethics with example and conclusion",
        [["article|right|duty|constitution|ethic|preamble", "Article/principle named"], ["example|case|real", "real-life example"], ["conclusion|therefore|learnt|learned", "conclusion"]]);
    case "yoga-wellbeing":
      return T(`Guided terminal for “${t}”: write practice name, breathing pattern, hold/repeat count, benefit and observation. Safety first.`,
        "Warm up, steady breath, no forcing. Stop on sharp pain/dizziness. Note body/mind effect after.",
        "# Practice: \n# Breathing: \n# Hold / repeat: \n# Benefit and observation: ",
        "Safe practice noted with breathing, benefit and observation",
        [["breath|inhale|exhale|pranayama|asana|pose|practice", "practice/breathing"], ["hold|repeat|seconds|minutes|rounds|times", "hold/repeat count"], ["benefit|observation|calm|balance|flexibility|relax", "benefit/observation"]]);
    default:
      return T(`Guided terminal for “${t}”: write aim, steps you did, result/output, conclusion.`,
        "Four clear lines: aim, steps, result, conclusion. Simple English is fine.",
        "# Aim: \n# Steps: \n# Result: \n# Conclusion: ",
        "Aim, steps, result and conclusion completed",
        [["aim|objective", "aim written"], ["step|method|procedure", "steps written"], ["result|output|observed", "result written"], ["conclusion|learnt|learned", "conclusion written"]]);
  }
}

const DIGITAL_TERMINALS: LabTerminal[] = [
  T("Half/full adder & subtractor: Sum = A xor B, Carry = A.B, full Sum = A xor B xor Cin, Cout = majority, Diff = A xor B, Borrow = (not A).B. Verilog assign equations or correct truth rows.",
    "1,1,1 full adder gives sum 1, carry 1. Half subtractor 0,1 gives diff 1, borrow 1.",
    "// assign sum = a ^ b; assign carry = a & b; ...",
    "Sum = A xor B, Carry = A.B; full adder/subtractor truth table correct (1,1,1 -> sum 1, carry 1)",
    [["sum\\s*=\\s*a\\s*\\^\\s*b", "sum equation"], ["carry\\s*=\\s*a\\s*&\\s*b", "carry equation"]]),
  T("MUX/DEMUX: MUX select 00->D0, 01->D1, 10->D2, 11->D3. DEMUX routes Din to Y0/Y1/Y2/Y3 by same select lines.",
    "With D = 1010 (D3=1,D2=0,D1=1,D0=0), MUX output for 00,01,10,11 is 0,1,0,1.",
    "// assign y = (s == 2'b00) ? d[0] : ...",
    "MUX: 00->D0, 01->D1, 10->D2, 11->D3; DEMUX routes Din to Y0/Y1/Y2/Y3",
    [["mux", "MUX"], ["demux", "DEMUX"]]),
  T("Encoder/decoder: encoder D0=000, D1=001, D5=101, D7=111 (one-hot input to code). Decoder Y = 1 << code (code to one-hot).",
    "Decoder shifts 1 to the code position: code 101 gives Y = 00100000.",
    "// case (d) 8'b00000001: code = 3'd0; ...  y = 8'b00000001 << code;",
    "Encoder: D0=000, D1=001, D5=101, D7=111; decoder Y = 1 << code",
    [["encoder", "encoder"], ["decoder", "decoder"]]),
  T("SR, JK, D flip-flops: SR set/reset with S=R=1 invalid. JK 00 hold, 01 reset, 10 set, 11 toggle. D: Q follows D at clock edge.",
    "JK toggle means Q <= ~Q. SR 11 is invalid for NOR latch.",
    "// case ({j,k}) 2'b00: q <= q; 2'b11: q <= ~q; ...",
    "SR set/reset, 11 invalid; JK 00 hold, 01 reset, 10 set, 11 toggle; D: Q follows D",
    [["jk", "JK flip-flop"], ["toggle|~q", "toggle"]]),
  T("Bi-directional shift register: load 1010, shift right with sin, shift left with sin, hold. Right: Q <= {sin, Q[3:1]}. Left: Q <= {Q[2:0], sin}.",
    "Load 1010 -> right sin=1 gives 1101 -> right sin=0 gives 0110 -> left sin=1 gives 1101.",
    "// 2'b01: q <= {sin, q[3:1]};  2'b10: q <= {q[2:0], sin};",
    "Load 1010 -> shift right 1 = 1101 -> shift right 0 = 0110 -> shift left 1 = 1101 -> hold",
    [["shift", "shift register"]]),
  T("4-bit synchronous and asynchronous counters: sync Q <= Q + 1 on clock. Async ripple: each T flip-flop clocked by previous Q, Q <= ~Q. Count 0..15 then wrap to 0.",
    "Both count same sequence; timing inside is different.",
    "// sync: q <= q + 1;  async: t_ff f1(q[0], reset, q[1]);",
    "Both counters count 0,1,2,...,15,0,1 (4-bit wrap)",
    [["counter", "counter"]]),
  T("8051 assembly data transfer & arithmetic/logic: MOV A,#25H store 30H; ADD #10H store 31H; SUBB, MUL, DIV, ANL, ORL, XRL, CPL; store results 30H-37H.",
    "25H + 10H = 35H. Final RAM: 30H=25H 31H=35H 32H=30H 33H=C0H 34H=0AH 35H=03H 36H=F3H 37H=F3H.",
    "        MOV A, #25H\n        MOV 30H, A\n        ; add, subtract, multiply, divide, logic...",
    "RAM: 30H=25H, 31H=35H, 32H=30H, 33H=C0H, 34H=0AH, 35H=03H, 36H=F3H, 37H=F3H",
    [["mov", "MOV"], ["add", "ADD"]]),
  T("8051 timers & serial with/without interrupts: timer reload TH0=3CH, TL0=B0H, poll TF0 and also ISR interrupt 1 with ET0=EA=1. Serial 9600 baud: SCON=50H, TH1=FDH, SBUF send, wait TI.",
    "11.0592 MHz crystal gives exact 9600 baud with TH1 = FDH.",
    "// TMOD, TH0=0x3C, TL0=0xB0, TR0=1; SCON=0x50, TH1=0xFD, SBUF=c;",
    "Serial sends at 9600 baud (TH1=FDH, SCON=50H); timer reload 3CB0H toggles LED, polling and interrupt",
    [["tmod", "timer mode"], ["scon", "serial control"]]),
  T("7-segment + matrix keyboard: segment codes for 0-9 are 3F 06 5B 4F 66 6D 7D 07 7F 6F. Scan keypad one row LOW at a time, read columns, display P0 = seg[digit].",
    "Press 5, then 9, then 0: display shows 5, 9, 0. Non-digit keys are ignored.",
    "// unsigned char code seg[10] = {0x3F,0x06,...};  P2 = ~(1 << row);  P0 = seg[digit];",
    "7-segment shows pressed digit (5, then 9, then 0); keypad row/column scan correct",
    [["seg", "segment codes"], ["keypad|keymap", "keypad scan"]]),
];

export function labTerminal(subjectId: string, title: string, index: number): LabTerminal {
  if (subjectId === "data-structures") return DS_TERMINALS[index] || genericTerminal(subjectId, title);
  if (subjectId === "dbms") return DBMS_TERMINALS[index] || genericTerminal(subjectId, title);
  if (subjectId === "operating-systems") return OS_TERMINALS[index] || genericTerminal(subjectId, title);
  if (subjectId === "digital-circuits") return DIGITAL_TERMINALS[index] || genericTerminal(subjectId, title);
  return genericTerminal(subjectId, title);
}

