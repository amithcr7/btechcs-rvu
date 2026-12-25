// Student-friendly notes PDF in a standard academic format:
// A4, 20 mm margins, heading hierarchy, cover page, contents with page
// numbers, numbered subjects/modules, tables, footer page numbers.
// Hand-rolled PDF (no dependencies), uncompressed streams so text stays
// searchable/copyable.

const PAGE_W = 595; // A4
const PAGE_H = 842;
const MARGIN = 56; // ~20 mm
const CONTENT_W = PAGE_W - MARGIN * 2;
const TOP = PAGE_H - 64;
const BOTTOM = 62;

const NAVY = "0.10 0.22 0.38";
const TEAL = "0.02 0.45 0.50";
const GREY = "0.35 0.38 0.42";
const LIGHT = "0.93 0.96 0.98";
const LIGHT_TEAL = "0.90 0.96 0.96";
const BORDER = "0.72 0.78 0.84";
const WHITE = "1 1 1";
const BLACK = "0.08 0.09 0.11";

type Font = "F1" | "F2" | "F3" | "F4"; // Helvetica, Helvetica-Bold, Courier, Helvetica-Oblique

export function cleanText(t: unknown): string {
  return String(t ?? "")
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/–|—/g, "-").replace(/₹/g, "Rs ").replace(/λ/g, "lambda")
    .replace(/×/g, "x").replace(/→/g, "->").replace(/≤/g, "<=").replace(/≥/g, ">=")
    .replace(/√/g, "sqrt").replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁻¹/g, "^-1")
    .replace(/·/g, ".").replace(/Σ/g, "Sigma").replace(/∞/g, "infinity")
    .replace(/θ/g, "theta").replace(/π/g, "pi").replace(/α/g, "alpha").replace(/β/g, "beta")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ").trim();
}
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

// Approximate Helvetica character widths (units of font size).
function charW(c: string, font: Font): number {
  if (font === "F3") return 0.6;
  if ("iljtfI.,:;'|! ".includes(c)) return c === " " ? 0.28 : 0.30;
  if ("mwMW".includes(c)) return 0.86;
  if (c >= "A" && c <= "Z") return 0.68;
  if (c >= "0" && c <= "9") return 0.556;
  if ("()[]{}-/".includes(c)) return 0.36;
  return 0.52;
}
export function textW(t: string, size: number, font: Font = "F1"): number {
  let w = 0;
  for (const c of t) w += charW(c, font) * size * (font === "F2" ? 1.04 : 1);
  return w;
}
export function wrapText(t: string, size: number, width: number, font: Font = "F1"): string[] {
  const words = cleanText(t).split(" ").filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    // Break very long words (URLs, code tokens) so nothing overflows.
    let w = word;
    while (textW(w, size, font) > width) {
      let cut = w.length - 1;
      while (cut > 1 && textW(w.slice(0, cut), size, font) > width) cut--;
      if (cur) { lines.push(cur); cur = ""; }
      lines.push(w.slice(0, cut));
      w = w.slice(cut);
    }
    const next = cur ? cur + " " + w : w;
    if (textW(next, size, font) > width && cur) { lines.push(cur); cur = w; }
    else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

class Doc {
  pages: string[][] = [];
  labels: string[] = [];
  y = TOP;
  label = "";
  constructor() { this.newPage(""); }
  newPage(label = this.label) {
    this.pages.push([]);
    this.labels.push(label);
    this.label = label;
    this.y = TOP;
  }
  get pageIndex() { return this.pages.length - 1; }
  private ops() { return this.pages[this.pages.length - 1]; }
  ensure(space: number) {
    if (this.y - space < BOTTOM) this.newPage();
  }
  raw(op: string) { this.ops().push(op); }
  text(t: string, x: number, y: number, size: number, font: Font = "F1", color = BLACK) {
    this.raw(`BT /${font} ${size} Tf ${color} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${esc(cleanText(t))}) Tj ET`);
  }
  rect(x: number, yTop: number, w: number, h: number, fill?: string, stroke?: string) {
    const y = yTop - h;
    if (fill) this.raw(`${fill} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    if (stroke) this.raw(`${stroke} RG 0.7 w ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
  }
  line(x1: number, x2: number, y: number, color = BORDER, width = 0.8) {
    this.raw(`${color} RG ${width} w ${x1.toFixed(1)} ${y.toFixed(1)} m ${x2.toFixed(1)} ${y.toFixed(1)} l S`);
  }
  gap(h: number) { this.y -= h; }

  // Wrapped paragraph; returns nothing. opts: indent, bullet/number prefix.
  para(t: string, opts: { size?: number; font?: Font; color?: string; indent?: number; leading?: number; prefix?: string; spaceAfter?: number } = {}) {
    const size = opts.size ?? 10.5;
    const leading = opts.leading ?? size * 1.48;
    const indent = opts.indent ?? 0;
    const prefix = opts.prefix ?? "";
    const prefixW = prefix ? textW(prefix, size, opts.font ?? "F1") + 4 : 0;
    const lines = wrapText(t, size, CONTENT_W - indent - prefixW, opts.font ?? "F1");
    lines.forEach((ln, i) => {
      this.ensure(leading);
      if (i === 0 && prefix) this.text(prefix, MARGIN + indent, this.y, size, opts.font ?? "F1", opts.color ?? BLACK);
      this.text(ln, MARGIN + indent + prefixW, this.y, size, opts.font ?? "F1", opts.color ?? BLACK);
      this.y -= leading;
    });
    this.y -= opts.spaceAfter ?? 4;
  }

  heading(t: string, level: 1 | 2 | 3) {
    const size = level === 1 ? 19 : level === 2 ? 14.5 : 11.5;
    const leading = size * 1.25;
    const lines = wrapText(t, size, CONTENT_W, "F2");
    this.ensure(lines.length * leading + 26); // keep heading with following text
    if (level === 3) this.gap(6);
    for (const ln of lines) {
      this.text(ln, MARGIN, this.y, size, "F2", level === 3 ? TEAL : NAVY);
      this.y -= leading;
    }
    if (level === 1) { this.line(MARGIN, MARGIN + CONTENT_W, this.y + 4, TEAL, 1.6); this.gap(10); }
    else if (level === 2) { this.line(MARGIN, MARGIN + CONTENT_W, this.y + 3, BORDER, 0.9); this.gap(8); }
    else this.gap(3);
  }

  bullet(t: string, boldLead?: string) {
    const size = 10.5, leading = 15.5;
    if (boldLead) {
      const lead = cleanText(boldLead) + ":";
      const leadW = textW(lead, size, "F2") + 10;
      const firstW = CONTENT_W - 22 - leadW;
      const words = cleanText(t).split(" ");
      let first = "";
      while (words.length && textW(first ? first + " " + words[0] : words[0], size) <= firstW)
        first = first ? first + " " + words.shift() : words.shift()!;
      const rest = words.length ? wrapText(words.join(" "), size, CONTENT_W - 22) : [];
      this.ensure(leading);
      this.text("-", MARGIN + 6, this.y, size, "F2", TEAL);
      this.text(lead, MARGIN + 22, this.y, size, "F2", NAVY);
      if (first) this.text(first, MARGIN + 22 + leadW, this.y, size);
      this.y -= leading;
      for (const ln of rest) {
        this.ensure(leading);
        this.text(ln, MARGIN + 22, this.y, size);
        this.y -= leading;
      }
      this.y -= 2.5;
      return;
    }
    const lines = wrapText(t, size, CONTENT_W - 22);
    lines.forEach((ln, i) => {
      this.ensure(leading);
      if (i === 0) this.text("-", MARGIN + 6, this.y, size, "F2", TEAL);
      this.text(ln, MARGIN + 22, this.y, size);
      this.y -= leading;
    });
    this.y -= 2.5;
  }

  // Shaded box with wrapped lines; splits across pages only if taller than a page.
  box(title: string, bodyLines: string[], opts: { mono?: boolean; fill?: string } = {}) {
    const size = opts.mono ? 9.5 : 10.5;
    const font: Font = opts.mono ? "F3" : "F1";
    const leading = opts.mono ? 14 : 15.5;
    const innerW = CONTENT_W - 24;
    const wrapped: string[] = [];
    for (const l of bodyLines) wrapped.push(...(opts.mono ? wrapText(l, size, innerW, font) : wrapText(l, size, innerW)));
    const titleH = title ? 18 : 6;
    const totalH = titleH + wrapped.length * leading + 12;
    if (totalH <= TOP - BOTTOM) this.ensure(totalH + 8);
    let remaining = [...wrapped];
    let first = true;
    while (first || remaining.length) {
      const avail = this.y - BOTTOM;
      const maxLines = Math.max(1, Math.floor((avail - (first ? titleH : 6) - 12) / leading));
      const chunk = remaining.slice(0, maxLines);
      remaining = remaining.slice(chunk.length);
      const h = (first ? titleH : 6) + chunk.length * leading + 12;
      this.rect(MARGIN, this.y + 4, CONTENT_W, h, opts.fill ?? LIGHT, BORDER);
      let cy = this.y - 10;
      if (first && title) { this.text(title, MARGIN + 12, cy, 10.5, "F2", NAVY); cy -= 18; }
      else cy -= 2;
      for (const ln of chunk) { this.text(ln, MARGIN + 12, cy, size, font); cy -= leading; }
      this.y -= h + 8;
      first = false;
      if (remaining.length) this.newPage();
    }
  }

  // Code block: preserve indentation, Courier, split long lines by characters.
  codeBlock(title: string, code: string) {
    const size = 8, leading = 10.5, maxChars = 92;
    const lines: string[] = [];
    for (const raw of String(code || "").split("\n")) {
      const clean = raw.replace(/\t/g, "    ").replace(/[^\x20-\x7E]/g, " ");
      if (clean.length <= maxChars) lines.push(clean);
      else for (let i = 0; i < clean.length; i += maxChars) lines.push((i ? "    " : "") + clean.slice(i, i + maxChars));
    }
    let remaining = lines; let first = true;
    while (first || remaining.length) {
      const titleH = first && title ? 18 : 6;
      // Never start a code/output box in the footer zone: move to next page.
      if (this.y - BOTTOM < titleH + leading + 12 && this.y < TOP - 20) { this.newPage(); continue; }
      const avail = this.y - BOTTOM;
      const maxLines = Math.max(1, Math.floor((avail - titleH - 12) / leading));
      const chunk = remaining.slice(0, maxLines); remaining = remaining.slice(chunk.length);
      const h = titleH + chunk.length * leading + 12;
      this.rect(MARGIN, this.y + 4, CONTENT_W, h, "0.96 0.97 0.99", BORDER);
      let cy = this.y - 10;
      if (first && title) { this.text(title, MARGIN + 12, cy, 10.5, "F2", NAVY); cy -= 18; } else cy -= 2;
      for (const ln of chunk) {
        if (ln.trim()) this.raw(`BT /F3 ${size} Tf ${BLACK} rg ${MARGIN + 12} ${cy.toFixed(1)} Td (${esc(ln)}) Tj ET`);
        cy -= leading;
      }
      this.y -= h + 8; first = false;
      if (remaining.length) this.newPage();
    }
  }

  // Standard table: header row shaded navy/white text, zebra rows, borders.
  table(headers: string[], rows: string[][], colWidths: number[], opts: { size?: number; monoCols?: number[] } = {}) {
    const size = opts.size ?? 10;
    const leading = size * 1.42;
    const pad = 6;
    const renderRow = (cells: string[], header: boolean, zebra: boolean) => {
      const wrapped = cells.map((c, i) =>
        wrapText(c, size, colWidths[i] - pad * 2, header ? "F2" : (opts.monoCols?.includes(i) ? "F3" : "F1")));
      const h = Math.max(...wrapped.map((w) => w.length)) * leading + pad * 1.6;
      this.ensure(h + 2);
      const top = this.y + 4;
      if (header) this.rect(MARGIN, top, CONTENT_W, h, NAVY);
      else if (zebra) this.rect(MARGIN, top, CONTENT_W, h, LIGHT);
      let x = MARGIN;
      cells.forEach((_, i) => {
        this.rect(x, top, colWidths[i], h, undefined, BORDER);
        wrapped[i].forEach((ln, li) => {
          this.text(ln, x + pad, this.y - 6 - li * leading, size,
            header ? "F2" : (opts.monoCols?.includes(i) ? "F3" : "F1"),
            header ? WHITE : BLACK);
        });
        x += colWidths[i];
      });
      this.y -= h;
    };
    renderRow(headers, true, false);
    rows.forEach((r, i) => {
      const wrapped = r.map((c, ci) => wrapText(c, size, colWidths[ci] - pad * 2, opts.monoCols?.includes(ci) ? "F3" : "F1"));
      const h = Math.max(...wrapped.map((w) => w.length)) * leading + pad * 1.6;
      if (this.y - h < BOTTOM && h <= TOP - BOTTOM - 60) {
        this.newPage();
        renderRow(headers, true, false);
      }
      renderRow(r, false, i % 2 === 1);
    });
    this.gap(10);
  }

  // Printable blank KWL chart: 3 columns, ruled lines for handwriting.
  kwlChart(subjectName: string) {
    this.heading(`KWL Chart - ${subjectName}`, 1);
    this.para("Fill K and W before starting this subject. Fill L after finishing. Write in your own simple words.", { spaceAfter: 12 });
    const cols: [string, string][] = [
      ["K - What I Know", `Before starting: what do you already know about ${subjectName}?`],
      ["W - What I Want to Know", "What do you want to learn in this subject?"],
      ["L - What I Learned", "After studying: what did you learn?"],
    ];
    const colW = CONTENT_W / 3;
    const top = this.y + 4;
    const headerH = 76;
    const bottom = BOTTOM + 6;
    cols.forEach(([title, prompt], i) => {
      const x = MARGIN + i * colW;
      this.rect(x, top, colW, headerH, NAVY, BORDER);
      let cy = top - 18;
      for (const ln of wrapText(title, 11, colW - 16, "F2")) { this.text(ln, x + 8, cy, 11, "F2", WHITE); cy -= 14; }
      cy -= 2;
      for (const ln of wrapText(prompt, 9.5, colW - 16)) { this.text(ln, x + 8, cy, 9.5, "F1", WHITE); cy -= 12.5; }
    });
    // Ruled handwriting lines + column borders
    for (let y = top - headerH - 30; y > bottom + 8; y -= 30) this.line(MARGIN, MARGIN + CONTENT_W, y, BORDER, 0.7);
    for (let i = 0; i <= 3; i++) {
      const x = MARGIN + i * colW;
      this.raw(`${BORDER} RG 0.7 w ${x.toFixed(1)} ${bottom} m ${x.toFixed(1)} ${top.toFixed(1)} l S`);
    }
    this.line(MARGIN, MARGIN + CONTENT_W, bottom, BORDER, 0.7);
    this.y = bottom - 10;
  }
}

// Formula / code / remember-box content per subject module (index 0-4).
const REMEMBER: Record<string, string[][]> = {
  "linear-algebra": [
    ["Ax = b", "Consistent iff rank(A) = rank([A|b])", "Unique solution (square A) iff det(A) != 0"],
    ["span{v1..vk} = all linear combinations", "Basis = independent + spanning", "rank + nullity = number of columns"],
    ["Av = lambda v,  v != 0", "Solve det(A - lambda I) = 0", "Sum of eigenvalues = trace, product = det"],
    ["proj_u(v) = ((v.u)/(u.u)) u", "Orthogonal: u.v = 0", "Q^T Q = I  =>  Q^-1 = Q^T"],
    ["Least squares: A^T A x = A^T b", "SVD: A = U Sigma V^T", "PCA keeps directions with biggest variance"],
  ],
  "data-structures": [
    ["Array access: O(1)", "Insert/delete in middle: O(n)", "malloc memory comes from heap"],
    ["Singly linked list: data + next", "Insert at head: O(1)", "Search: O(n), no random access"],
    ["Stack = LIFO (push/pop)", "Queue = FIFO (enqueue/dequeue)", "Circular queue wastes no space"],
    ["Binary search: O(log n), sorted array only", "Hashing average search: O(1)", "Collision: chaining or open addressing"],
    ["BST inorder traversal = sorted order", "Balanced tree height: O(log n)", "Heap: parent smaller (min) or bigger (max)"],
  ],
  "dbms": [
    ["CREATE TABLE Student (id INT PRIMARY KEY,", "  name VARCHAR(50) NOT NULL, marks INT);", "INSERT / SELECT / UPDATE / DELETE = DML"],
    ["Entity = thing, Attribute = property", "1:1, 1:N, M:N relationships", "Weak entity needs owner entity key"],
    ["1NF: atomic values, no repeating groups", "2NF: no partial dependency", "3NF: no transitive dependency"],
    ["SELECT ... FROM ... JOIN ... ON ...", "GROUP BY + HAVING filters groups", "Trigger runs automatically on an event"],
    ["ACID: Atomic, Consistent, Isolated, Durable", "COMMIT saves, ROLLBACK undoes", "Deadlock: two transactions wait forever"],
  ],
  "operating-systems": [
    ["pwd, ls -l, cd, mkdir, ps aux", "System call = safe request to kernel", "Kernel mode vs user mode"],
    ["FCFS / SJF / Round Robin scheduling", "Turnaround = finish - arrival", "Waiting = turnaround - burst"],
    ["Mutex = lock for one thread", "Semaphore = counter with wait/signal", "Deadlock needs 4 conditions together"],
    ["Page fault = page not in RAM", "FIFO / LRU / Optimal replacement", "Thrashing = too many page faults"],
    ["FCFS / SSTF / SCAN disk scheduling", "Inode stores file information", "Seek time + rotational delay + transfer"],
  ],
  "digital-circuits": [
    ["Half adder: Sum = A xor B, Carry = A.B", "MUX selects 1 of many inputs", "BCD sum > 9: add 0110"],
    ["SR / JK / D / T flip-flops", "D flip-flop: Q(next) = D", "Edge triggering avoids race-around"],
    ["Shift register moves bits left/right", "RAM = volatile, ROM = non-volatile", "PLA / PAL implement logic functions"],
    ["Mod-n counter counts 0 to n-1", "Ripple = async, synchronous = same clock", "FSM: state + input -> next state, output"],
    ["8051: 8-bit microcontroller", "Ports P0-P3, timers, serial port", "MOV, ADD, SJMP are common instructions"],
  ],
  "entrepreneurial-mindset": [
    ["TAM > SAM > SOM", "Value proposition in one clear line", "Opportunity = idea + customers + money"],
    ["MVP = smallest testable product", "Build - Measure - Learn loop", "Pivot = change direction with evidence"],
    ["Revenue - Cost = Profit", "Break-even: fixed cost / margin per unit", "Cash flow is not the same as profit"],
    ["Customer segments + value proposition", "Business Model Canvas: 9 blocks", "Channels reach customers, partners help"],
    ["Pitch: problem, solution, market, ask", "Know your numbers before investors ask", "Team and traction build trust"],
  ],
  "engineering-explorations": [
    ["HP = top view plane, VP = front view plane", "First-angle projection (BIS, India)", "Always label views and scale"],
    ["Isometric: axes at 120 degrees", "True length vs apparent length", "Section view shows inside details"],
    ["CAD: sketch -> constrain -> extrude", "Save versions, use layers", "Check units before drawing"],
    ["Design thinking: empathise, define,", "  ideate, prototype, test", "Prototype cheap, learn fast"],
    ["Measure twice, cut once", "Tolerance = allowed size variation", "Safety first in every workshop task"],
  ],
  "exploring-science": [
    ["n-type: electrons majority", "p-type: holes majority", "Diode conducts mainly one way"],
    ["Bragg law: 2d sin(theta) = n lambda", "Miller indices name crystal planes", "Packing factor = filled volume / total"],
    ["Nano = 10^-9 m scale", "Surface area grows as size shrinks", "Quantum effects appear at nano size"],
    ["Laser: stimulated emission, coherent light", "Optical fibre: total internal reflection", "Numerical aperture shows light gathering"],
    ["Superconductor: zero resistance below Tc", "Meissner effect expels magnetic field", "Applications: MRI, maglev, power cables"],
  ],
  "constitution-ethics": [
    ["Preamble: Justice, Liberty, Equality, Fraternity", "Fundamental Rights: Articles 12-35", "Directive Principles: Articles 36-51"],
    ["Parliament: Lok Sabha + Rajya Sabha + President", "Judicial review checks laws", "Federalism: Union, State, Concurrent lists"],
    ["Election Commission conducts elections", "CAG audits government money", "UPSC recruits civil services"],
    ["Ethics = right conduct at work", "Conflict of interest must be declared", "Whistle-blowing protects public interest"],
    ["IPR: patent, copyright, trademark", "Cyber law: IT Act 2000", "Professional code: honesty, safety, respect"],
  ],
  "yoga-wellbeing": [
    ["Eight stages: Yama to Samadhi", "Suryanamaskara = 12 steps with breath", "Warm up before every practice"],
    ["Standing asanas build balance and strength", "Breathe slowly, never force a pose", "Stop if there is sharp pain"],
    ["Sitting asanas improve posture and focus", "Pranayama = controlled breathing", "Nadi Shodhana balances the mind"],
    ["Prone/supine asanas strengthen the back", "Relaxation (Shavasana) is part of practice", "Regularity beats intensity"],
    ["Yoga for stress: breath + movement + rest", "Sleep, food and screen habits matter", "10 minutes daily is a good start"],
  ],
};

function examTips(subject: any, m: any): string[] {
  const terms = (m.concepts || []).map((c: any) => cleanText(c.term));
  const tips = [
    `Start every answer with a one-line definition. Key terms here: ${terms.slice(0, 3).join(", ")}.`,
    "Give one small example or diagram after the definition. Examiners give marks for clear examples.",
    "Write steps in order, one step per line. Do not mix all steps in one long paragraph.",
  ];
  if (/algebra|science|digital/i.test(subject.name)) tips.push("Show formula first, then substitute values, then write the final answer with units if any.");
  else if (/data|dbms|operating/i.test(subject.name)) tips.push("Write code/SQL/commands neatly in a box and add the expected output below it.");
  else tips.push("End with a 2-line conclusion in your own simple words.");
  return tips;
}

interface TocEntry { title: string; page: number; level: 0 | 1 }

export function buildSubjectNotesPdf(subject: any, formulas: [string, string][], labs: any[] = [], references: Record<string, any> = {}): { pdf: string; pages: number } {
  // One subject only: its 5 modules, its lab programs (required lab
  // subjects only), its textbook references, and the formula sheet only
  // for Linear Algebra. No all-subject study plan; a short subject study
  // tip is included instead (see How to Use page).
  return buildNotesPdf([subject],
    subject.id === "linear-algebra" ? formulas : [],
    undefined,
    labs.filter((l: any) => l.subjectId === subject.id),
    { [subject.id]: references[subject.id] },
    true);
}

export function buildNotesPdf(subjects: any[], formulas: [string, string][], studyPlan?: any, labs: any[] = [], references: Record<string, any> = {}, singleSubject = false): { pdf: string; pages: number } {
  // ---- Body first (formula sheet, subjects, study plan) so TOC page
  // numbers are exact. Front matter (4 pages): cover, how-to-use,
  // contents, then KWL chart page for a single subject (combined book:
  // 2 contents pages instead of KWL).
  const FRONT = 4;
  const body = new Doc();
  const toc: TocEntry[] = [];
  const tocPage = () => body.pageIndex + FRONT + 1;

  // Formula sheet (Linear Algebra only; empty list skips it)
  if (formulas.length) {
  body.label = "Linear Algebra Formula Sheet";
  body.heading("Linear Algebra Formula Sheet", 1);
  body.para("Keep this sheet open while solving problems. First write the formula, then put the values, then check the answer.", { spaceAfter: 10 });
  toc.push({ title: "Linear Algebra Formula Sheet", page: tocPage(), level: 0 });
  body.table(["Formula name", "Formula (simple form)"], formulas.map(([n, f]) => [n, f]),
    [150, CONTENT_W - 150], { monoCols: [1] });
  body.box("How to use a formula in the exam", [
    "1. Write what is given and what you must find.",
    "2. Write the formula from this sheet.",
    "3. Put the numbers in, one step at a time.",
    "4. Box the final answer and check: does the answer look reasonable?",
  ], { fill: LIGHT_TEAL });
  }

  subjects.forEach((sub: any, si: number) => {
    body.newPage(`${sub.name} (${sub.code})`);
    toc.push({ title: singleSubject ? `${sub.name} (${sub.code})` : `Subject ${si + 1}: ${sub.name} (${sub.code})`, page: tocPage(), level: 0 });
    body.para(singleSubject ? `${sub.code} - SEMESTER II` : `SUBJECT ${si + 1} OF ${subjects.length}`, { size: 10, font: "F2", color: TEAL, spaceAfter: 2 });
    body.heading(sub.name, 1);
    body.table(["Course code", "Credits", "Modules", "Assessment"],
      [[sub.code, String(sub.credits ?? "-"), String(sub.modules.length), "CIE 70 + SEE 30, pass 40"]],
      [110, 80, 80, CONTENT_W - 270]);
    if (sub.note) body.para(sub.note, { font: "F4", color: GREY });
    body.heading("What this subject is about", 3);
    body.para(sub.overview || "", { spaceAfter: 10 });
    body.heading("Modules in this subject", 3);
    body.table(["Module", "Topic", "Hours"],
      sub.modules.map((m: any, mi: number) => [singleSubject ? String(mi + 1) : `${si + 1}.${mi + 1}`, cleanText(m.title).replace(/^Module \d+:\s*/i, ""), String(m.hours ?? "-")]),
      [70, CONTENT_W - 130, 60]);
    body.para("Study one module at a time. Read the summary, learn the key points, do the worked example yourself, then try the practice questions without seeing the answers.", { font: "F4", color: GREY });

    sub.modules.forEach((m: any, mi: number) => {
      const title = cleanText(m.title).replace(/^Module \d+:\s*/i, "");
      const modLabel = singleSubject ? `Module ${mi + 1}` : `Module ${si + 1}.${mi + 1}`;
      body.label = `${sub.name} - ${modLabel}`;
      if (body.y < TOP - 20) {
        body.ensure(120); // never leave a module heading alone at page bottom
        if (body.y < TOP - 20) { body.gap(10); body.line(MARGIN, MARGIN + CONTENT_W, body.y + 6, TEAL, 1.2); body.gap(14); }
      }
      toc.push({ title: `${modLabel}  ${title}`, page: tocPage(), level: 1 });
      body.para(`${sub.name.toUpperCase()} (${sub.code})`, { size: 9.5, font: "F2", color: TEAL, spaceAfter: 2 });
      body.heading(`${modLabel}: ${title}`, 2);
      const isMaths = sub.id === "linear-algebra" && (m.mathsPractice || []).length > 0;
      const terms = (m.concepts || []).map((c: any) => cleanText(c.term));
      body.table(["Study time (approx.)", "Main terms to learn"],
        [[`${m.hours ?? "-"} hours`, terms.join(", ")]],
        [130, CONTENT_W - 130], { size: 9.5 });

      body.heading(isMaths ? "1. Short notes" : "1. Simple summary", 3);
      body.para(m.summary || "");
      body.heading("2. Key points to remember", 3);
      for (const c of m.concepts || []) {
        body.bullet(c.simple, cleanText(c.term));
        // DSA: algorithm + example C code + output after every concept.
        if (c.algorithm?.length && c.code) {
          body.para("Algorithm:", { font: "F2", color: NAVY, indent: 22, spaceAfter: 2 });
          c.algorithm.forEach((step: string, i: number) =>
            body.para(step, { prefix: `${i + 1}.`, indent: 32, spaceAfter: 2 }));
          body.codeBlock("Example Code (C)", c.code);
          body.codeBlock("Output", c.output || "");
        }
      }
      if (!isMaths && m.example) {
        body.heading("3. Real-life example", 3);
        body.box("", [m.example], { fill: LIGHT_TEAL });
      }
      if (!isMaths && m.worked) {
        body.heading("4. Worked example (step by step)", 3);
        body.para(m.worked.title || "", { font: "F2", color: NAVY, spaceAfter: 4 });
        (m.worked.steps || []).forEach((s: string, i: number) =>
          body.para(s, { prefix: `Step ${i + 1}.`, indent: 10, spaceAfter: 3 }));
        if (m.worked.answer) body.box("Answer", [m.worked.answer], { fill: LIGHT_TEAL });
      }
      const remember = REMEMBER[sub.id]?.[mi];
      if (remember?.length) {
        body.heading(isMaths ? "3. Formula / must-remember box" : "5. Formula / code / must-remember box", 3);
        body.box("", remember, { mono: true });
      }
      if (isMaths) {
        // Maths: more questions, different difficulty, solution after each.
        body.heading("4. Practice questions with solutions (Easy / Medium / Hard)", 3);
        body.para("Try each question on paper first. Then read the solution given just after it.", { font: "F4", color: GREY });
        for (const level of ["Easy", "Medium", "Hard"]) {
          body.heading(`${level} questions`, 3);
          m.mathsPractice.filter((q: any) => q.level === level).forEach((q: any, qi: number) => {
            body.para(q.q, { prefix: `${level} Q${qi + 1}.`, font: "F2", spaceAfter: 2 });
            String(q.solution).split("\n").forEach((line: string, li: number) =>
              body.para(line, { prefix: li === 0 ? "Solution:" : "", indent: 14, spaceAfter: 2 }));
            body.gap(6);
          });
        }
      } else {
        body.heading("6. Exam tips", 3);
        for (const tip of examTips(sub, m)) body.bullet(tip);
        body.heading("7. Practice questions (answers given)", 3);
        (m.questions || []).slice(0, 3).forEach((q: any, qi: number) => {
          body.para(q.q, { prefix: `Q${qi + 1}.`, font: "F2", spaceAfter: 2 });
          body.para(q.a, { prefix: "Ans.", indent: 14, spaceAfter: 8 });
        });
      }
      body.para("Tick when done:  [ ] Summary read   [ ] Key points learnt   [ ] Worked example done myself   [ ] Practice questions tried",
        { size: 9.5, color: GREY, spaceAfter: 0 });
    });
  });

  if (labs?.length) {
    body.newPage("Lab Programs - Full Programs");
    toc.push({ title: "Appendix: Lab Programs (Full Programs)", page: tocPage(), level: 0 });
    body.heading("Appendix: Lab Programs (Full Programs)", 1);
    body.para(singleSubject
      ? `${subjects[0].name} lab programs (${labs.length} labs). Every lab in standard record format: Aim, Algorithm, Full Program, Sample Input, Sample Output, Explanation and Viva. Write in your record in this same order. Change sample values and run the program yourself before writing output.`
      : "Required lab subjects only: Data Structures, DBMS, Operating Systems and Digital Circuits (40 labs). Every lab in standard record format: Aim, Algorithm, Full Program, Sample Input, Sample Output, Explanation and Viva. Write in your record in this same order. Change sample values and run the program yourself before writing output.", { spaceAfter: 10 });
    subjects.forEach((sub: any, si: number) => {
      const subLabs = labs.filter((l: any) => l.subjectId === sub.id);
      if (!subLabs.length) return;
      body.newPage(`${sub.name} - Lab Programs`);
      toc.push({ title: `Lab Programs: ${sub.name} (${sub.code})`, page: tocPage(), level: 1 });
      body.heading(`${sub.name} (${sub.code}) - Lab Programs`, 2);
      subLabs.forEach((l: any) => {
        body.label = `${sub.name} Lab ${l.number}`;
        body.ensure(140);
        body.heading(singleSubject ? `Lab ${l.number}: ${cleanText(l.title)}` : `Lab ${si + 1}.${l.number}: ${cleanText(l.title)}`, 3);
        body.para(l.aim, { prefix: "Aim:", spaceAfter: 6 });
        body.heading("Algorithm", 3);
        (l.algorithm || l.steps || []).forEach((a: string, i: number) => body.para(a, { prefix: `${i + 1}.`, indent: 10, spaceAfter: 2 }));
        body.heading(`Full Program (${l.language || "Worked format"})`, 3);
        body.codeBlock("", l.program || "");
        if (l.sampleInput) { body.heading("Sample Input", 3); body.codeBlock("", l.sampleInput); }
        body.heading("Sample Output", 3); body.codeBlock("", l.sampleOutput || l.expected || "");
        if (l.explanation?.length) { body.heading("Explanation", 3); l.explanation.forEach((e: string) => body.bullet(e)); }
        body.heading("Viva Q&A", 3);
        (l.viva || []).forEach((v: any) => { body.para(v.q, { prefix: "Q.", font: "F2", spaceAfter: 1 }); body.para(v.a, { prefix: "Ans.", indent: 14, spaceAfter: 5 }); });
        body.gap(8); body.line(MARGIN, MARGIN + CONTENT_W, body.y + 6, BORDER, 0.9); body.gap(12);
      });
    });
  }

  if (references && Object.keys(references).length) {
    body.newPage("Textbook References");
    toc.push({ title: "Appendix: Textbook References (from Syllabus PDF)", page: tocPage(), level: 0 });
    body.heading("Appendix: Textbook References", 1);
    body.para("Text Books and Reference Books exactly as listed in the shared RVU syllabus PDFs. Legal links only (Free PDF / Publisher / Library) are shown under each book on the website References page; books without a verified legal link: search in college library.", { spaceAfter: 10 });
    subjects.forEach((sub: any) => {
      const r = references[sub.id] || {};
      body.heading(`${sub.name} (${sub.code})`, 2);
      body.heading("Text Books", 3);
      if (r.textBooks?.length) r.textBooks.forEach((b: any, i: number) => { body.para(typeof b === "string" ? b : b.title, { prefix: `${i + 1}.`, indent: 10, spaceAfter: 1 }); body.para(b?.link ? `${b.linkType}: ${b.link}` : "Search in college library", { font: "F4", color: GREY, indent: 22, spaceAfter: 3 }); });
      else body.para("Not listed in syllabus PDF.", { font: "F4", color: GREY });
      body.heading("Reference Books", 3);
      if (r.referenceBooks?.length) r.referenceBooks.forEach((b: any, i: number) => { body.para(typeof b === "string" ? b : b.title, { prefix: `${i + 1}.`, indent: 10, spaceAfter: 1 }); body.para(b?.link ? `${b.linkType}: ${b.link}` : "Search in college library", { font: "F4", color: GREY, indent: 22, spaceAfter: 3 }); });
      else body.para("Not listed in syllabus PDF.", { font: "F4", color: GREY });
      if (r.note) body.para(r.note, { font: "F4", color: GREY });
    });
  }

  if (studyPlan?.weeks?.length) {
    body.newPage("14-Week Study Plan");
    toc.push({ title: "Appendix: 14-Week Study Plan", page: tocPage(), level: 0 });
    body.heading("Appendix: 14-Week Study Plan", 1);
    body.para("A simple plan to finish all subjects before exams. Pick your daily pace and follow the weeks in order. Revision weeks are as important as learning weeks.", { spaceAfter: 10 });
    if (studyPlan.paces?.length) {
      body.table(["Daily pace", "How to split your time"],
        studyPlan.paces.map((p: any) => [p.label, p.split]), [140, CONTENT_W - 140]);
    }
    body.table(["Week", "Focus", "What to study"],
      studyPlan.weeks.map((w: any) => [String(w.week), w.focus, (w.tasks || []).join("; ")]),
      [48, 130, CONTENT_W - 178], { size: 9.5 });
  }

  // ---- Front matter: cover, how-to-use, contents (exactly FRONT pages)
  const front = new Doc();
  // Cover
  front.rect(0, PAGE_H, PAGE_W, 150, NAVY);
  front.text("RV UNIVERSITY", MARGIN, PAGE_H - 70, 13, "F2", WHITE);
  front.text("School of Computer Science and Engineering", MARGIN, PAGE_H - 92, 11, "F1", WHITE);
  front.text("B.Tech. (Hons.) Computer Science and Engineering", MARGIN, PAGE_H - 112, 11, "F1", WHITE);
  front.y = PAGE_H - 240;
  front.para(singleSubject ? `SEMESTER II - ${subjects[0].code}` : "SEMESTER II", { size: 13, font: "F2", color: TEAL, spaceAfter: 14 });
  for (const ln of wrapText(singleSubject ? `${subjects[0].name} Notes` : "Simple-English Study Notes", 30, CONTENT_W, "F2")) {
    front.text(ln, MARGIN, front.y, 30, "F2", NAVY); front.y -= 38;
  }
  front.gap(6);
  front.line(MARGIN, MARGIN + 120, front.y, TEAL, 2.5); front.gap(22);
  front.para(singleSubject
    ? `${subjects[0].modules.length} modules${labs.length ? `  |  ${labs.length} full lab programs` : ""}  |  Textbook references${formulas.length ? "  |  Formula sheet" : ""}  |  Simple English`
    : `All ${subjects.length} subjects  |  ${subjects.reduce((n:any,s:any)=>n+s.modules.length,0)} modules  |  ${labs.length} full lab programs  |  Textbook references  |  Formula sheet`,
    { size: 11.5, color: GREY, spaceAfter: 26 });
  if (singleSubject) {
    front.table(["Module", "Topic"],
      subjects[0].modules.map((m: any, i: number) => [String(i + 1), cleanText(m.title).replace(/^Module \d+:\s*/i, "")]),
      [80, CONTENT_W - 80], { size: 10 });
  } else {
    front.table(["Subject", "Code"],
      subjects.map((s: any, i: number) => [`${i + 1}. ${s.name}`, s.code]),
      [CONTENT_W - 110, 110], { size: 10 });
  }
  front.para("Assessment: CIE 70 + SEE 30. Pass mark 40 (minimum 28 in CIE and 12 in SEE).",
    { font: "F2", color: NAVY, spaceAfter: 6 });
  front.para("BTech Hons RVU study website: btechcs-rvu.onrender.com", { color: GREY });

  // How to use
  front.newPage("How to use these notes");
  front.heading("How to Use These Notes", 1);
  front.para("These notes are written in very simple English. Every module follows the same fixed order, so you always know where to look:", { spaceAfter: 8 });
  const isMathsPdf = singleSubject && subjects[0].id === "linear-algebra";
  front.table(["Section in every module", "What to do"],
    isMathsPdf
      ? [["1. Short notes", "Read first. Maths notes are short on purpose."],
         ["2. Key points to remember", "Learn these definitions and rules."],
         ["3. Formula box", "Revise this box one day before the exam."],
         ["4. Practice questions", "9 per module: Easy, Medium, Hard. Try on paper first, solution is given after each question."]]
      : [["1. Simple summary", "Read first. This is the full module in short."],
         ["2. Key points to remember", "Learn these definitions. Most exam questions come from here."],
         ["3. Real-life example", "Connect the topic to daily life. It helps you remember."],
         ["4. Worked example", "Cover the steps, try yourself, then check step by step."],
         ["5. Formula / code box", "Revise this box one day before the exam."],
         ["6. Exam tips", "How to write answers and get full marks."],
         ["7. Practice questions", "Try without seeing answers. Then check."]],
    [190, CONTENT_W - 190]);
  front.heading("A good study method (repeat for every module)", 3);
  (isMathsPdf
    ? ["Read the short notes and key points slowly, one time.",
       "Do Easy questions first, then Medium, then Hard. Always on paper.",
       "Check the solution after each question. Find where your step went wrong.",
       "Redo wrong questions next day without seeing solution.",
       "Tick the checklist at the end of the module."]
    : ["Read the summary slowly, one time.",
       "Read key points and say each definition aloud in your own words.",
       "Do the worked example on paper without looking at the steps.",
       "Answer the 3 practice questions in writing.",
       "Tick the checklist at the end of the module. Next day, revise for 10 minutes before starting a new module."]
  ).forEach((s, i) => front.para(s, { prefix: `${i + 1}.`, indent: 10, spaceAfter: 3 }));
  front.heading("Marks rule (read once, remember always)", 3);
  front.table(["Part", "Maximum marks", "Minimum to pass"],
    [["CIE (internal: tests, labs, assignments)", "70", "28"],
     ["SEE (semester-end exam)", "30", "12"],
     ["Total", "100", "40"]],
    [CONTENT_W - 220, 110, 110]);
  if (singleSubject) {
    front.heading(`Study tip for ${subjects[0].name}`, 3);
    front.para(labs.length
      ? "Do one module, then do its related lab program in the same week. Reading plus doing together is the fastest way to remember. Revise the must-remember boxes every Sunday."
      : "Do one module at a time and revise the must-remember boxes every Sunday. Short daily study beats one long day before the exam.", { spaceAfter: 8 });
  }
  front.box("One honest note", [
    "These are study notes to help you understand. Always also read your class notes and the official syllabus. If any topic in class is different, follow your teacher.",
  ], { fill: LIGHT_TEAL });

  // Contents (entries were recorded with exact page numbers).
  // Single-subject PDFs: KWL chart is front page 4, right after Contents.
  if (singleSubject) toc.unshift({ title: `KWL Chart - ${subjects[0].name}`, page: 4, level: 0 });
  const contentsPages = singleSubject ? 1 : 2;
  const perPage = Math.ceil(toc.length / contentsPages);
  for (let p = 0; p < contentsPages; p++) {
    front.newPage("Contents");
    front.heading(p === 0 ? "Contents" : "Contents (continued)", 1);
    for (const e of toc.slice(p * perPage, (p + 1) * perPage)) {
      const indent = e.level === 1 ? 22 : 0;
      const size = e.level === 1 ? 10 : 10.5;
      const font: Font = e.level === 1 ? "F1" : "F2";
      const pageStr = String(e.page);
      const titleLines = wrapText(e.title, size, CONTENT_W - indent - 46, font);
      titleLines.forEach((ln, li) => {
        front.ensure(17);
        front.text(ln, MARGIN + indent, front.y, size, font, e.level === 1 ? BLACK : NAVY);
        if (li === titleLines.length - 1) {
          const dotsX = MARGIN + indent + textW(ln, size, font) + 6;
          const pageX = MARGIN + CONTENT_W - textW(pageStr, size, font);
          if (pageX - dotsX > 14) {
            front.text(".".repeat(Math.floor((pageX - dotsX) / textW(".", size, font))), dotsX, front.y, size, "F1", GREY);
          }
          front.text(pageStr, pageX, front.y, size, font, NAVY);
        }
        front.y -= 16.5;
      });
      if (e.level === 0) front.gap(3.5);
    }
  }

  if (singleSubject) {
    front.newPage("KWL Chart");
    front.kwlChart(subjects[0].name);
  }

  // ---- Assemble with header/footer on every page except the cover
  const allPages = [...front.pages, ...body.pages];
  const allLabels = [...front.labels, ...body.labels];
  const total = allPages.length;
  const objects: string[] = [];
  // 1 catalog, 2 pages, 3-6 fonts, then page/content pairs from 7
  const pageIds = allPages.map((_, i) => 7 + i * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => id + " 0 R").join(" ")}] /Count ${total} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  objects[5] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>";
  objects[6] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>";
  allPages.forEach((ops, i) => {
    const extra: string[] = [];
    if (i > 0) {
      const label = cleanText(allLabels[i] || "Semester II Notes");
      extra.push(`BT /F1 8.5 Tf ${GREY} rg ${MARGIN} ${PAGE_H - 40} Td (${esc("BTech Hons RVU - Semester II Notes")}) Tj ET`);
      const labelW = textW(label, 8.5);
      extra.push(`BT /F1 8.5 Tf ${GREY} rg ${(PAGE_W - MARGIN - labelW).toFixed(1)} ${PAGE_H - 40} Td (${esc(label)}) Tj ET`);
      extra.push(`${BORDER} RG 0.7 w ${MARGIN} ${PAGE_H - 47} m ${PAGE_W - MARGIN} ${PAGE_H - 47} l S`);
      extra.push(`${BORDER} RG 0.7 w ${MARGIN} 48 m ${PAGE_W - MARGIN} 48 l S`);
      extra.push(`BT /F1 8.5 Tf ${GREY} rg ${MARGIN} 36 Td (${esc("Simple-English notes - RV University B.Tech. (Hons.) CSE, Semester II")}) Tj ET`);
      const pg = `Page ${i + 1} of ${total}`;
      extra.push(`BT /F2 9 Tf ${NAVY} rg ${(PAGE_W - MARGIN - textW(pg, 9, "F2")).toFixed(1)} 36 Td (${esc(pg)}) Tj ET`);
    }
    const content = [...ops, ...extra].join("\n");
    objects[7 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents ${8 + i * 2} 0 R >>`;
    objects[8 + i * 2] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n` +
    offsets.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n ").join("\n") +
    `\ntrailer << /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return { pdf, pages: total };
}
