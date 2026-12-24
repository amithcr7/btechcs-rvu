// Lab / tutorial / practical list exactly as in the shared RVU Semester II syllabus PDF.
// Titles live in content-parts/*.json (labs arrays); detail is generated here in simple English.
export const LAB_XP = 30;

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
  return subjects.flatMap((s) =>
    (s.labs || []).map((title: string, i: number) => {
      const g = GUIDES[s.id] || GUIDES["data-structures"];
      const kind = s.id === "linear-algebra" ? "Tutorial" : "Lab / Practical";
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
      };
    })
  );
}
