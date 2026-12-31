const app = document.getElementById("app");
let CONTENT = null, ME = null, PUBLIC_META = null;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Owner account badge. The server decides master status (ADMIN_EMAILS) and
// sends isMaster/role; the client only renders the badge from that flag.

// --- Clean URLs + difficulty signal + glass bubbles (same as Cyber Sec Academy) ---
function navigate(path){ if(location.pathname!==path) history.pushState({},"",path); route(); }
const GLOW_COLORS=["#34d399","#5b8cff","#ff9a3d","#ff5c8a","#b388ff","#ffe45c","#22d3ee","#f87171","#2dd4bf","#a3e635"];
const glowFor=(i)=>GLOW_COLORS[Math.abs(i)%GLOW_COLORS.length];
function difficultySignal(level){
  const map={Beginner:1,Easy:1,Foundation:1,Intermediate:2,Medium:2,Core:2,Advanced:3,Hard:3,Expert:3};
  const filled=map[level]||1;
  const color=filled===1?"#34d399":filled===2?"#fbbf24":"#f87171";
  const bars=[12,20,30].map((h,i)=>`<rect x="${i*13}" y="${32-h}" width="9" height="${h}" rx="3" fill="${i<filled?color:"none"}" stroke="${i<filled?color:"#95a3bc"}" stroke-width="2"/>`).join("");
  return `<span class="difficulty-signal" role="img" aria-label="Difficulty ${esc(level)}"><svg width="38" height="34" viewBox="0 0 38 34" aria-hidden="true">${bars}</svg><span>${esc(level)}</span></span>`;
}
function subjectLevel(s){
  if(["linear-algebra","data-structures","operating-systems"].includes(s.id)) return "Advanced";
  if(["dbms","digital-circuits"].includes(s.id)) return "Intermediate";
  return "Beginner";
}
const moduleLevel=(i)=> i<2?"Beginner":i<4?"Intermediate":"Advanced";
function certBadge(code,label,color){
  return `<span class="cert-badge" style="--cert:${color}"><span class="cert-shield">🛡️</span><span><b>${esc(code)}</b><small>${esc(label)}</small></span></span>`;
}
function learningMapHtml(){
  const nodes=(CONTENT.subjects||[]).map((s,i)=>{
    const p=ME?subjectProgress(s):{done:0,total:s.modules?.length||5,pct:0};
    const state=p.pct===100?"✅":p.done>0?"▶️":"🔓";
    return `<a class="map-node" href="/subject/${s.id}" aria-label="${esc(s.name)} ${p.pct}% done">
      <span class="glass-bubble" style="--glow:${glowFor(i)}">${s.icon}<span class="bubble-state">${state}</span></span>
      <b>${esc(s.name)} →</b><small>${p.pct}% · ${p.done}/${p.total} modules</small>${difficultySignal(subjectLevel(s))}</a>`;
  }).join("");
  return `<section class="learning-map"><h2>🫧 Your Learning Map</h2>
  <p class="muted">Ella subjects open — lock illa. Bubble mele cursor move maadi, doddadagutte. Click maadidre subject open aagutte.</p>
  <div class="map-bubbles">${nodes}</div>
  <p class="signal-legend">${difficultySignal("Beginner")} ${difficultySignal("Intermediate")} ${difficultySignal("Advanced")}</p></section>`;
}
const masterBadge = (isMaster) => isMaster ? ` <span class="pill master-pill">👑 Master ID</span>` : "";
async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { "content-type": "application/json" }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}
const post = (path, body) => api(path, { method: "POST", body: JSON.stringify(body || {}) });
function videoEmbed(v){
  return `<div class="video-wrap"><button type="button" class="video-facade" data-youtube-id="${esc(v.youtubeId)}" data-title="${esc(v.title)}" aria-label="Play ${esc(v.title)} here"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg"><span class="video-play" aria-hidden="true">▶</span><span class="video-hint">Tap to play here</span></button></div>`;
}
document.addEventListener("click",(e)=>{
  const btn=e.target.closest(".video-facade"); if(!btn) return;
  const id=btn.dataset.youtubeId||"";
  if(!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
  const wrap=btn.closest(".video-wrap"); if(!wrap) return;
  wrap.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${esc(btn.dataset.title||"Video")}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
});

// Notes PDF download: fetch first, save once. Direct navigation to the PDF
// URL while the free server sleeps makes the browser retry the download in
// a loop (Render wake page), so never navigate there automatically.
// notes-download-start
async function fetchNotesPdf(url, onStatus, deps = {}) {
  const fetchFn = deps.fetch || fetch;
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const now = deps.now || Date.now;
  const deadline = now() + 90000;
  while (true) {
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
      let res;
      try {
        res = await fetchFn(url, { headers: { accept: "application/pdf" }, cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
      } finally { if (timer) clearTimeout(timer); }
      if (res.status === 401 || res.status === 403) throw new Error("notes-login-required");
      const ct = (res.headers && res.headers.get ? res.headers.get("content-type") : "") || "";
      if (res.ok && ct.toLowerCase().includes("application/pdf")) {
        const blob = await res.blob();
        const head = await blob.slice(0, 4).text();
        if (head === "%PDF") return blob;
      }
      // 502/503/HTML wake page or non-PDF: do not save, wait and retry.
    } catch (e) {
      if (e && e.message === "notes-login-required") throw e;
      /* network error / timeout while waking: retry below */
    }
    if (now() >= deadline) throw new Error("notes-download-timeout");
    if (onStatus) onStatus("Server waking up... please wait, do not tap again");
    await sleep(3000);
  }
}
// notes-download-end
let notesDownloadInFlight = false;
let lastWakePing = 0;
function wakeServer() {
  const t = Date.now();
  if (t - lastWakePing < 60000) return;
  lastWakePing = t;
  fetch("/healthz", { cache: "no-store" }).catch(() => {});
}
document.addEventListener("click", async (e) => {
  const link = e.target.closest("a[data-notes-download]");
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button && e.button !== 0)) return; // keep right-click / new-tab fallback
  e.preventDefault();
  if (notesDownloadInFlight) return; // one tap = at most one download
  notesDownloadInFlight = true;
  const originalText = link.textContent;
  let msg = link.parentElement ? link.parentElement.querySelector(".notes-download-msg") : null;
  if (!msg) {
    msg = document.createElement("div");
    msg.className = "notes-download-msg";
    link.insertAdjacentElement("afterend", msg);
  }
  msg.textContent = "";
  link.setAttribute("aria-disabled", "true");
  link.textContent = "Preparing PDF... please wait";
  try {
    const blob = await fetchNotesPdf(link.href, (status) => { link.textContent = status; });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = link.dataset.filename || "btech-hons-rvu-notes.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
    link.textContent = "✅ Downloaded";
    await new Promise((r) => setTimeout(r, 2500));
  } catch (err) {
    msg.textContent = err && err.message === "notes-login-required"
      ? "Please login again, then tap download. Notes are for logged-in students only."
      : "Server did not wake up. Please wait 1 minute and tap download again.";
  } finally {
    link.textContent = originalText;
    link.removeAttribute("aria-disabled");
    notesDownloadInFlight = false;
  }
});


const drawer = document.getElementById("drawer"), scrim = document.getElementById("scrim");
function openDrawer(v) { drawer.classList.toggle("open", v); scrim.hidden = !v; }
document.getElementById("menuBtn").onclick = () => openDrawer(true);
document.getElementById("drawerClose").onclick = () => openDrawer(false);
scrim.onclick = () => openDrawer(false);
drawer.addEventListener("click", (e) => { if (e.target.tagName === "A") openDrawer(false); });

function renderDrawer() {
  const account = ME ? [`<div class="drawer-account"><b>${esc(ME.user.name)}</b>${masterBadge(ME.user.isMaster)}${ME.user.isMaster ? `<br><span class="muted">Owner account — not a student account</span>` : ""}</div>`] : [];
  const group=(title,icon,links,open=false)=>`<details class="drawer-group" ${open?"open":""}><summary>${icon} ${title}</summary>${links.join("")}</details>`;
  const links=[...account,
    `<a href="/">🏠 Dashboard</a>`,
    group("Learn","📚",[
      `<a href="/plan">🗓️ Study Plan</a>`,`<a href="/search">🔍 Search Lessons</a>`,`<a href="/videos">🎬 Video References</a>`,
      ...(CONTENT?.subjects||[]).map((s)=>`<a href="/subject/${s.id}">${s.icon} ${esc(s.name)}</a>`)],true),
    group("Practice","🧪",[
      `<a href="/labs">🧪 Labs & Practicals</a>`,`<a href="/coding">💻 Coding Practice</a>`,
      `<a href="/formula">🧮 Formula Sheet & Notes PDF</a>`,`<a href="/references">📖 Textbook References</a>`]),
    group("Compete","🏆",[
      `<a href="/daily">⚡ Daily Challenge</a>`,`<a href="/mock">📄 Mock Test CIE+SEE</a>`,
      `<a href="/pyq">📚 PYQ Papers + Practice</a>`,`<a href="/hackathon">🏆 Hackathons</a>`,`<a href="/badges">🏅 Badges</a>`]),
    group("Account","👤",[
      ...(ME?[` <a href="/profile">👤 Profile & Settings</a>`]:[`<a href="/login">🔐 Login</a>`,`<a href="/register">✨ Create account</a>`]),
      ...(ME?.user?.isAdmin ? [`<a href="/admin">${ME.user.isMaster ? "👑 Master ID — Users" : "🛡️ Admin — Users"}</a>`] : [])]),
  ];
  document.getElementById("drawerLinks").innerHTML = links.join("");
  const stats = document.getElementById("topStats");
  stats.textContent = ME ? `${ME.user.isMaster ? "👑 Master ID · " : ""}⭐ ${ME.xp} XP · 🔥 ${ME.streak} day streak` : "";
}
function level(xp) { return Math.floor(xp / 500) + 1; }
function subjectProgress(s) {
  const done = s.modules.filter((m) => ME?.progress?.[m.id]).length;
  return { done, total: s.modules.length, pct: Math.round((done / s.modules.length) * 100) };
}
function totalLessons(){return CONTENT.subjects.reduce((a,s)=>a+s.modules.length,0);}
function badges() {
  const doneCount = Object.values(ME?.progress || {}).filter(Boolean).length;
  const quizBest = Object.values(ME?.quizzes || {});
  const subjectDone = CONTENT.subjects.filter((s) => subjectProgress(s).done === s.modules.length).length;
  return [
    ["🌱", "First Step", "Finish 1 lesson", doneCount >= 1],
    ["📚", "Bookworm", "Finish 5 lessons", doneCount >= 5],
    ["🚀", "Halfway Hero", `Finish ${Math.ceil(totalLessons()/2)} lessons`, doneCount >= Math.ceil(totalLessons()/2)],
    ["🏆", "Course Champion", `Finish all ${totalLessons()} lessons`, doneCount >= totalLessons()],
    ["🎯", "Subject Master", "Finish 1 full subject", subjectDone >= 1],
    ["🧠", "Quiz Star", "Score 80%+ in any quiz", quizBest.some((q) => q.total && q.best / q.total >= 0.8)],
    ["👑", "Quiz King/Queen", `Score 80%+ in all ${CONTENT.subjects.length} quizzes`, quizBest.length >= CONTENT.subjects.length && quizBest.every((q) => q.best / q.total >= 0.8)],
    ["🔥", "7-Day Streak", "Study 7 days in a row", (ME?.streak || 0) >= 7],
    ["⭐", "XP Hunter", "Earn 1000 XP", (ME?.xp || 0) >= 1000],
    ["🏆", "First Hackathon", "Finish 1 scored hackathon (Weekly or Pro)", (ME?.hackathon?.scoredCount || 0) >= 1],
    ["🥇", "Hackathon Star", "Score 800+ in Weekly Hackathon", (ME?.hackathon?.weeklyBest || 0) >= 800],
    ["💎", "Pro Hacker", "Score 800+ in Pro Hackathon", (ME?.hackathon?.proBest || 0) >= 800],
  ];
}

function authView(mode = "login") {
  const isReg = mode === "register";
  app.innerHTML = `
  <section class="hero"><h1>🎓 BTech Hons RVU</h1>
  <p><b>RV University B.Tech. (Hons.) CSE — Semester II Study Website</b></p>
  <p>Simple-English lessons for all ${CONTENT.subjects.length} Semester II subjects (6 main + alternate/shared). Learn step by step, earn XP and badges.</p>
  <p><span class="pill">CIE 70 (min 28)</span><span class="pill">SEE 30 (min 12)</span><span class="pill">Pass 40</span></p></section>
  <div class="grid">${CONTENT.subjects.map((s) => `<div class="card"><div class="subject-icon">${s.icon}</div><h3>${esc(s.name)}</h3><p class="muted">${s.code} · ${s.credits} credits · 5 modules</p><p>${difficultySignal(subjectLevel(s))}</p>${s.note?`<p><span class="pill">Alternate / Shared</span></p>`:""}<p>${esc(s.overview)}</p></div>`).join("")}</div>
  <div class="card" style="max-width:520px;margin:22px auto">
    <h2>${isReg ? "Create account" : mode === "reset" ? "Forgot password" : "Login"}</h2>
    <div id="authMsg"></div>
    <form id="authForm">
      ${isReg ? `<label>Your name</label><input name="name" placeholder="Enter your full name" required>` : ""}
      <label>Email</label><input name="email" type="email" placeholder="you@example.com" required>
      ${mode === "reset" ? `<label>Recovery code</label><input name="recoveryCode" placeholder="XXXX-XXXX-XXXX" required>` : ""}
      <label>${mode === "reset" ? "New password" : "Password"}</label>
      <input name="password" type="password" placeholder="Minimum 8 characters" required>
      ${isReg ? `<label>Study pace</label><select name="paceHours"><option value="1">1 hour a day</option><option value="2">2 hours a day</option><option value="3" selected>3+ hours a day</option></select>` : ""}
      <button class="btn" style="width:100%">${isReg ? "Register & Start" : mode === "reset" ? "Reset Password" : "Login"}</button>
    </form>
    <p class="muted">${isReg ? `Already have account? <a href="/login">Login</a>` : `New here? <a href="/register">Create account</a> · <a href="/reset">Forgot password?</a>`}</p>
  </div>`;
  document.getElementById("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const msg = document.getElementById("authMsg");
    try {
      if (mode === "reset") {
        const r = await post("/api/auth/reset", { email: fd.email, recoveryCode: fd.recoveryCode, newPassword: fd.password });
        msg.innerHTML = `<div class="success">Password changed ✅<br>Your <b>new recovery code</b> is <code>${esc(r.recoveryCode)}</code><br>Save it safely. Now <a href="/login">login</a>.</div>`;
        return;
      }
      const r = await post(isReg ? "/api/auth/register" : "/api/auth/login", fd);
      if (r.needsTotp) {
        msg.innerHTML = `<div class="card"><h3>🔐 2FA Code</h3><p class="muted">${esc(r.message || "Enter the 6-digit code from your authenticator app.")}<br>No app? Type your recovery code instead (this turns 2FA off).</p>
        <label>6-digit code</label><input id="totpCode" inputmode="numeric" autocomplete="one-time-code" placeholder="123456">
        <button class="btn" id="totpGo" style="width:100%">Verify & Login</button><div id="totpMsg"></div></div>`;
        document.getElementById("totpGo").onclick = async () => {
          try {
            const r2 = await post("/api/auth/login/totp", { challengeToken: r.challengeToken, code: document.getElementById("totpCode").value });
            if (r2.recoveryCode) sessionStorage.setItem("recoveryCode", r2.recoveryCode);
            await loadMe(); await loadContent(); navigate("/"); renderTutor();
          } catch (ex2) { document.getElementById("totpMsg").innerHTML = `<div class="error">${esc(ex2.message)}</div>`; }
        };
        return;
      }
      if (isReg && r.recoveryCode) {
        sessionStorage.setItem("recoveryCode", r.recoveryCode);
      }
      await loadMe(); await loadContent(); navigate("/"); renderTutor();
    } catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
}

function verifyEmailView() {
  app.innerHTML = `<div class="card" style="max-width:520px;margin:22px auto">
  <h2>📧 Verify your email</h2>
  <p>We sent a <b>6-digit code</b> to <b>${esc(ME.user.email)}</b>. Type it here. Code works for 10 minutes.</p>
  <div id="verifyMsg"></div>
  <label>6-digit code</label><input id="verifyCode" inputmode="numeric" autocomplete="one-time-code" placeholder="123456">
  <button class="btn" id="verifyGo" style="width:100%">Verify Email</button>
  <button class="btn secondary" id="verifyResend" style="width:100%;margin-top:8px">Resend Code</button>
  <button class="btn secondary" id="verifyLogout" style="width:100%;margin-top:8px">Logout</button></div>`;
  const msg = document.getElementById("verifyMsg");
  document.getElementById("verifyGo").onclick = async () => {
    try {
      ME = { ...ME, ...(await post("/api/auth/email/verify", { code: document.getElementById("verifyCode").value })) };
      await loadContent(); renderDrawer(); navigate("/");
    } catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  document.getElementById("verifyResend").onclick = async () => {
    try { const r = await post("/api/auth/email/resend"); msg.innerHTML = `<div class="success">${esc(r.message)}</div>`; }
    catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  document.getElementById("verifyLogout").onclick = async () => { await post("/api/auth/logout"); ME = null; CONTENT = PUBLIC_META; renderDrawer(); navigate("/login"); };
}

function homeView() {
  const code = sessionStorage.getItem("recoveryCode");
  if (code) sessionStorage.removeItem("recoveryCode");
  const totalDone = CONTENT.subjects.reduce((a, s) => a + subjectProgress(s).done, 0);
  const next = CONTENT.subjects.flatMap((s) => s.modules.map((m, i) => ({ s, m, i })))
    .find(({ s, m, i }) => !ME.progress[m.id] && (i === 0 || ME.progress[s.modules[i - 1].id]));
  app.innerHTML = `
  ${code ? `<div class="success"><b>Save your recovery code:</b> <code>${esc(code)}</code><br>If you forget your password, this code resets it. We cannot show it again. <button class="btn secondary" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(code)}')">Copy</button></div>` : ""}
  <section class="hero"><h1>Hello, ${esc(ME.user.name)} 👋${masterBadge(ME.user.isMaster)}</h1>
  <p>Level ${level(ME.xp)} · ⭐ ${ME.xp} XP · 🔥 ${ME.streak} day streak · ${totalDone}/${totalLessons()} lessons done</p>
  <div class="bar"><div style="width:${Math.round(totalDone / totalLessons() * 100)}%"></div></div>
  ${next ? `<a class="btn" href="/lesson/${next.m.id}">▶ Continue: ${esc(next.s.name)} — ${esc(next.m.title)}</a>` : `<p>🎉 All lessons finished. Great work!</p>`}
  <a class="btn secondary" href="/daily">⚡ Daily Challenge ${ME.dailyDone ? "(done today ✅)" : ""}</a>
  <a class="btn secondary" href="/plan">🗓️ Study Plan</a></section>
  ${learningMapHtml()}<h2>Your Subjects</h2>
  <div class="grid">${CONTENT.subjects.map((s) => { const p = subjectProgress(s); const q = ME.quizzes[s.id]; return `
    <div class="card"><div class="subject-icon">${s.icon}</div><h3>${esc(s.name)}</h3>
    <p class="muted">${s.code} · ${s.credits} credits · L-T-P ${s.ltp}</p><p>${difficultySignal(subjectLevel(s))}</p>${s.note?`<p><span class="pill">Alternate / Shared</span> <span class="muted">${esc(s.note)}</span></p>`:""}<p>${esc(s.overview)}</p>
    <div class="bar"><div style="width:${p.pct}%"></div></div>
    <p class="muted">${p.done}/${p.total} modules ${q ? `· Quiz best ${q.best}/${q.total}` : ""}</p>
    <a class="btn" href="/subject/${s.id}">Open Subject</a>
    <a class="btn secondary" href="/quiz/${s.id}">Quiz</a>
    <a class="btn secondary" href="/flashcards/${s.id}">Flashcards</a></div>`; }).join("")}
  </div>
  <h2 style="margin-top:28px">New Tools</h2><div class="grid">
  <div class="card"><h3>🎬 Video References</h3><p>Free videos for main subjects with Watch-for notes, play in same screen.</p><a class="btn" href="/videos">Watch</a></div>
  <div class="card"><h3>📄 Mock Test CIE+SEE</h3><p>Practice mock, 80% pass, fresh questions on retry. Not real previous papers.</p><a class="btn" href="/mock">Start Mock</a></div>
  <div class="card"><h3>📚 PYQ Papers</h3><p>Real RVU previous papers (student archive) + PYQ-style practice, 80% pass.</p><a class="btn" href="/pyq">Open PYQ</a></div>
  <div class="card"><h3>🧪 Labs & Practicals</h3><p>${(ME.labsDone||[]).filter(id=>(CONTENT.labs||[]).some(l=>l.id===id)).length}/${(CONTENT.labs||[]).length} labs done. Required lab subjects only: DS, DBMS, OS, Digital. Aim, steps, output, viva. +30 XP each.</p><a class="btn" href="/labs">Open Labs</a></div>
  <div class="card"><h3>💻 Coding Practice</h3><p>Data Structures + SQL terminal challenges, +40 XP each.</p><a class="btn" href="/coding">Practice</a></div>
  <div class="card"><h3>🏆 Hackathons</h3><p>Weekly Hackathon (20 hard questions, 30 min) + Pro Hackathon (12 practical challenges). Score /1000, leaderboard, one scored try every week.</p><a class="btn" href="/hackathon">Open Hackathons</a></div>
  <div class="card"><h3>🧮 Formula Sheet + Subject Notes</h3><p>Linear Algebra formulas + separate notes PDF for each subject.</p><a class="btn" href="/formula">Open</a></div></div>`;
}

function subjectView(id) {
  const s = CONTENT.subjects.find((x) => x.id === id);
  if (!s) return notFound();
  wakeServer();
  const kwl = (ME.kwl && ME.kwl[s.id]) || { know: "", want: "", learned: "" };
  app.innerHTML = `<p><a href="/">← Home</a></p>
  <section class="hero" style="background:linear-gradient(135deg,${s.color},#7c3aed)"><h1>${s.icon} ${esc(s.name)}</h1>
  <p>${s.code} · ${s.credits} credits · L-T-P ${s.ltp} · CIE 70 + SEE 30 · Pass 40</p><p>${difficultySignal(subjectLevel(s))}</p>${s.note?`<p><span class="pill">Alternate / Shared</span> ${esc(s.note)}</p>`:""}<p>${esc(s.overview)}</p>
  <a class="btn" href="/quiz/${s.id}">📝 Subject Quiz</a><a class="btn secondary" href="/flashcards/${s.id}">🃏 Flashcards</a><a class="btn good" href="/api/notes/${s.id}.pdf" data-notes-download data-filename="btech-hons-rvu-${s.id}-notes.pdf">⬇ Download ${esc(s.name)} Notes PDF</a>
  <p class="muted">Separate notes for this subject only: ${s.modules.length} modules${(CONTENT.labs||[]).some(l=>l.subjectId===s.id)?` + ${(CONTENT.labs||[]).filter(l=>l.subjectId===s.id).length} lab programs`:""} + textbook references${s.id==="linear-algebra"?" + formula sheet":""}.</p></section>
  <h2>📋 KWL Chart — ${esc(s.name)}</h2>
  <div class="card"><p class="muted">Fill <b>K</b> and <b>W</b> before starting this subject. Fill <b>L</b> after studying. Saved for your account only.</p>
  <div class="kwl-grid">
    <label class="kwl-col"><b>K — What I Know</b><span>Before starting: what do you already know about ${esc(s.name)}?</span><textarea id="kwlKnow" maxlength="2000" rows="6" placeholder="Write here...">${esc(kwl.know)}</textarea></label>
    <label class="kwl-col"><b>W — What I Want to Know</b><span>What do you want to learn in this subject?</span><textarea id="kwlWant" maxlength="2000" rows="6" placeholder="Write here...">${esc(kwl.want)}</textarea></label>
    <label class="kwl-col"><b>L — What I Learned</b><span>After studying: what did you learn?</span><textarea id="kwlLearned" maxlength="2000" rows="6" placeholder="Write here...">${esc(kwl.learned)}</textarea></label>
  </div>
  <button class="btn good" id="kwlSave">Save KWL Chart</button> <span id="kwlMsg" class="muted"></span></div>
  <h2>Modules (all open)</h2>
  ${s.modules.map((m, i) => {
    const done = !!ME.progress[m.id];
    return `<div class="module-row"><div style="font-size:24px">${done ? "✅" : "▶️"}</div>
    <div class="grow"><b>Module ${i + 1}: ${esc(m.title)}</b><br><span class="muted">${m.hours} hrs · ${done ? "Completed" : "Ready to learn"}</span><br>${difficultySignal(moduleLevel(i))}</div>
    <a class="btn" href="/lesson/${m.id}">${done ? "Revise" : "Start"}</a></div>`;
  }).join("")}
  ${(s.labs&&s.labs.length)?`<h2>Lab Programs / Practicals</h2>
  <div class="card"><p class="muted">Exact list from shared syllabus PDF. Open a lab for left question + right compiler, full program, sample output and viva.</p><ol>${s.labs.map((l) => `<li>${esc(l)}</li>`).join("")}</ol>
  <a class="btn" href="/labs/${s.id}">🧪 Open ${esc(s.name)} Labs</a></div>`:""}
  <h2>📖 Textbook References</h2>
  <div class="card"><p class="muted">Exactly as listed in the shared syllabus PDF. Legal links only — Free PDF / Publisher / Library.</p>${referencesHtml(s)}</div>`;
  document.getElementById("kwlSave").onclick = async () => {
    const b = document.getElementById("kwlSave"), msg = document.getElementById("kwlMsg");
    b.disabled = true; msg.textContent = "Saving...";
    try {
      const r = await post("/api/kwl", { subjectId: s.id,
        know: document.getElementById("kwlKnow").value,
        want: document.getElementById("kwlWant").value,
        learned: document.getElementById("kwlLearned").value });
      ME = { ...ME, ...r }; renderDrawer();
      msg.textContent = "Saved ✅";
    } catch (e) { msg.textContent = e.message; }
    b.disabled = false;
  };
}

function lessonView(id) {
  let found = null;
  for (const s of CONTENT.subjects) s.modules.forEach((m, i) => { if (m.id === id) found = { s, m, i }; });
  if (!found) return notFound();
  const { s, m, i } = found;
  const done = !!ME.progress[m.id];
  const next = s.modules[i + 1];
  const isMaths = s.id === "linear-algebra" && (m.mathsPractice || []).length > 0;
  app.innerHTML = `<p><a href="/subject/${s.id}">← ${esc(s.name)}</a></p>
  <h1>${s.icon} Module ${i + 1}: ${esc(m.title)}</h1>
  <p>${difficultySignal(moduleLevel(i))} <span class="pill">${m.hours} hours</span><span class="pill">${done ? "✅ Completed" : "Not completed yet"}</span></p>
  ${isMaths
    ? `<div class="card"><h3>📌 Short Notes</h3><p>${esc(m.summary)}</p><p class="muted">Maths = short notes + more practice questions. Try each question first, then tap Show solution.</p></div>`
    : `<div class="card"><h3>📌 In Simple Words</h3><p>${esc(m.summary)}</p>
  <h3>🌍 Real-Life Example</h3><p>${esc(m.example)}</p></div>`}
  <h2>Key Concepts</h2>
  ${m.concepts.map((c) => `<div class="concept"><b>${esc(c.term)}</b><br>${esc(c.simple)}${c.algorithm ? `<div class="dsa-example"><b>Algorithm</b><ol>${c.algorithm.map((step) => `<li>${esc(step)}</li>`).join("")}</ol><b>Example Code (C)</b><pre class="lab-io">${esc(c.code)}</pre><b>Output</b><pre class="lab-io">${esc(c.output)}</pre></div>` : ""}</div>`).join("")}
  ${isMaths ? "" : `<div class="card"><h3>✏️ Worked Example: ${esc(m.worked.title)}</h3>
  <ol>${m.worked.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
  <p><b>Answer:</b> ${esc(m.worked.answer)}</p></div>`}
  ${(CONTENT.videos||[]).some(v=>v.subjectId===s.id)?`<h2>🎬 Watch Reference</h2><p class="muted">Tap a video — it plays here on this page.</p>`:""}${(CONTENT.videos||[]).filter(v=>v.subjectId===s.id).map(v=>`<div class="card" style="margin:10px 0">${videoEmbed(v)}<b>${esc(v.title)}</b><br><span class="muted">${esc(v.channel)} · ${esc(v.module)}</span><p>${esc(v.watchFor)}</p></div>`).join("")}
  ${isMaths
    ? `<h2>✏️ Practice Questions — Easy / Medium / Hard</h2>
  <p class="muted">9 questions for this module. Solve on paper first. Then tap Show solution to check step by step.</p>
  ${["Easy", "Medium", "Hard"].map((level) => `<h3>${level} Questions</h3>` + m.mathsPractice.filter((q) => q.level === level).map((q, n) => `<div class="card" style="margin:10px 0">${difficultySignal(level)} <span class="pill">${level} ${n + 1}</span><p><b>${esc(q.q)}</b></p><details><summary>Show solution</summary><pre class="lab-io" style="white-space:pre-wrap">${esc(q.solution)}</pre></details></div>`).join("")).join("")}`
    : `<h2>🛠️ Hands-On Practice</h2>
  ${m.practice.map((p, n) => `<label class="step"><input type="checkbox"><span><b>Step ${n + 1}:</b> ${esc(p.step)}<br><span class="expected">Expected: ${esc(p.expected)}</span></span></label>`).join("")}
  <h2>❓ Check Your Understanding</h2>
  ${m.questions.map((q) => `<details><summary>${esc(q.q)}</summary><p class="muted">Hint: ${esc(q.hint)}</p><p><b>Answer:</b> ${esc(q.a)}</p></details>`).join("")}`}
  <div id="lessonMsg"></div>
  <button class="btn good" id="completeBtn">${done ? "✅ Completed (tap to undo)" : "Mark Complete (+50 XP)"}</button>
  ${next ? `<a class="btn secondary" href="/lesson/${next.id}">Next Module →</a>` : `<a class="btn secondary" href="/quiz/${s.id}">Take Subject Quiz →</a>`}`;
  document.getElementById("completeBtn").onclick = async () => {
    try { ME = { ...ME, ...(await post("/api/progress", { lessonId: m.id, done: !done })) }; renderDrawer(); route(); }
    catch (e) { document.getElementById("lessonMsg").innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  };
}

function planView() {
  const pace = CONTENT.studyPlan.paces.find((p) => p.hours === ME.user.paceHours) || CONTENT.studyPlan.paces[2];
  app.innerHTML = `<h1>🗓️ 14-Week Study Plan</h1>
  <div class="card"><h3>Your pace: ${esc(pace.label)}</h3><p>${esc(pace.split)}</p>
  <p>${CONTENT.studyPlan.paces.map((p) => `<button class="btn ${p.hours === ME.user.paceHours ? "" : "secondary"}" data-pace="${p.hours}">${p.label}</button>`).join("")}</p>
  <p class="muted">Priority: Data Structures and DBMS first (4 credits each). Revise every Sunday. Daily challenge keeps your streak.</p></div>
  ${CONTENT.studyPlan.weeks.map((w) => `<div class="card" style="margin:12px 0"><h3>Week ${w.week}: ${esc(w.focus)}</h3><ul>${w.tasks.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("")}`;
  app.querySelectorAll("[data-pace]").forEach((b) => b.onclick = async () => {
    ME = { ...ME, ...(await post("/api/settings", { paceHours: Number(b.dataset.pace) })) }; route();
  });
}

function quizView(id) {
  const s = CONTENT.subjects.find((x) => x.id === id);
  if (!s) return notFound();
  const answers = new Array(s.quiz.length).fill(null);
  app.innerHTML = `<p><a href="/subject/${s.id}">← ${esc(s.name)}</a></p><h1>📝 ${esc(s.name)} Hard Quiz</h1>
  <p>${difficultySignal("Advanced")}</p><p class="muted">Hard Quiz — application and calculation questions. Take your time. ${s.quiz.length} questions. Best score is saved. +10 XP for every new best-score point.</p><div id="quizBox"></div>
  <button class="btn" id="submitQuiz">Submit Quiz</button><div id="quizMsg"></div>`;
  const box = document.getElementById("quizBox");
  function draw(results) {
    box.innerHTML = s.quiz.map((q, qi) => `<div class="card" style="margin:12px 0"><b>Q${qi + 1}. ${esc(q.q)}</b>
      ${q.options.map((o, oi) => `<button class="option ${answers[qi] === oi ? "selected" : ""} ${results ? (results[qi].answer === oi ? "correct" : answers[qi] === oi ? "wrong" : "") : ""}" data-q="${qi}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}
      ${results ? `<p>${results[qi].correct ? "✅ Correct" : "❌ Wrong"} — ${esc(results[qi].explain)}</p>` : ""}</div>`).join("");
    box.querySelectorAll(".option").forEach((b) => b.onclick = () => { if (!results) { answers[+b.dataset.q] = +b.dataset.o; draw(); } });
  }
  draw();
  document.getElementById("submitQuiz").onclick = async () => {
    if (answers.includes(null)) { document.getElementById("quizMsg").innerHTML = `<div class="error">Please answer all questions first.</div>`; return; }
    try {
      const r = await post("/api/quiz", { subjectId: s.id, answers });
      ME = { ...ME, ...r }; renderDrawer(); draw(r.results);
      document.getElementById("quizMsg").innerHTML = `<div class="success">Score: <b>${r.score}/${r.total}</b> ${r.score / r.total >= 0.8 ? "🎉 80%+ — great!" : "— revise the wrong ones and try again."}</div>`;
    } catch (e) { document.getElementById("quizMsg").innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  };
}

function flashcardsView(id) {
  const s = CONTENT.subjects.find((x) => x.id === id);
  if (!s) return notFound();
  let idx = 0, flipped = false;
  app.innerHTML = `<p><a href="/subject/${s.id}">← ${esc(s.name)}</a></p><h1>🃏 ${esc(s.name)} Flashcards</h1>
  <p class="muted">Tap card to flip. Say the answer in your mind first.</p><div id="fc"></div>
  <button class="btn secondary" id="fcPrev">← Previous</button><button class="btn" id="fcNext">Next →</button>
  <button class="btn secondary" id="fcShuffle">🔀 Shuffle</button>`;
  const cards = [...s.flashcards];
  function draw() {
    const c = cards[idx];
    document.getElementById("fc").innerHTML = `<div class="flashcard" id="fcCard">${esc(flipped ? c.back : c.front)}</div><p class="muted" style="text-align:center">Card ${idx + 1} / ${cards.length} · ${flipped ? "Answer side" : "Question side — tap to flip"}</p>`;
    document.getElementById("fcCard").onclick = () => { flipped = !flipped; draw(); };
  }
  draw();
  document.getElementById("fcNext").onclick = () => { idx = (idx + 1) % cards.length; flipped = false; draw(); };
  document.getElementById("fcPrev").onclick = () => { idx = (idx - 1 + cards.length) % cards.length; flipped = false; draw(); };
  document.getElementById("fcShuffle").onclick = () => { cards.sort(() => Math.random() - 0.5); idx = 0; flipped = false; draw(); };
}

async function dailyView() {
  app.innerHTML = `<h1>⚡ Daily Challenge</h1><p class="muted">Loading today's 5 questions...</p>`;
  let start;
  try { start = await post("/api/daily/start"); }
  catch (e) { app.innerHTML = `<h1>⚡ Daily Challenge</h1><div class="error">${esc(e.message)}</div>`; return; }
  const picks = start.questions;
  const answers = new Array(picks.length).fill(null);
  app.innerHTML = `<h1>⚡ Daily Challenge</h1><p class="muted">5 hard questions from all subjects. Application and calculation — take your time. +20 XP once a day. ${ME.dailyDone ? `Already done today: ${ME.dailyDone.correct}/${ME.dailyDone.total} ✅ (practice again for fun, no extra XP)` : ""}</p><div id="dailyBox"></div>
  <button class="btn" id="submitDaily">Submit</button><div id="dailyMsg"></div>`;
  const box = document.getElementById("dailyBox");
  function draw(results) {
    box.innerHTML = picks.map((p, qi) => `<div class="card" style="margin:12px 0"><span class="pill">${p.subjectIcon || ""} ${esc(p.subjectName)}</span><br><b>Q${qi + 1}. ${esc(p.q)}</b>
    ${p.options.map((o, oi) => `<button class="option ${answers[qi] === oi ? "selected" : ""} ${results ? (results[qi].answer === oi ? "correct" : answers[qi] === oi ? "wrong" : "") : ""}" data-q="${qi}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}
    ${results ? `<p>${results[qi].correct ? "✅ Correct" : "❌ Wrong"} — ${esc(results[qi].explain)}</p>` : ""}</div>`).join("");
    box.querySelectorAll(".option").forEach((b) => b.onclick = () => { if (!results) { answers[+b.dataset.q] = +b.dataset.o; draw(); } });
  }
  draw();
  document.getElementById("submitDaily").onclick = async () => {
    if (answers.includes(null)) { document.getElementById("dailyMsg").innerHTML = `<div class="error">Answer all 5 questions first.</div>`; return; }
    try {
      const r = await post("/api/daily", { attemptId: start.attemptId, answers: answers.map((choice) => ({ choice })) });
      ME = { ...ME, ...r }; renderDrawer(); draw(r.results);
      document.getElementById("dailyMsg").innerHTML = `<div class="success">Score: <b>${r.correct}/${r.total}</b> · Streak 🔥 ${ME.streak} days</div>`;
    } catch (e) { document.getElementById("dailyMsg").innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  };
}

function searchView() {
  app.innerHTML = `<h1>🔍 Search Lessons</h1><input id="q" placeholder="Type a topic, example: deadlock, hashing, eigenvalues">
  <div id="results"></div>`;
  const input = document.getElementById("q"), results = document.getElementById("results");
  function draw() {
    const term = input.value.trim().toLowerCase();
    const hits = CONTENT.subjects.flatMap((s) => s.modules.map((m, i) => ({ s, m, i })))
      .filter(({ s, m }) => !term || (s.name + " " + m.title + " " + m.summary + " " + m.concepts.map((c) => c.term).join(" ")).toLowerCase().includes(term));
    results.innerHTML = hits.length ? hits.map(({ s, m, i }) => {
      return `<div class="module-row"><div>${s.icon}</div><div class="grow"><b>${esc(m.title)}</b><br><span class="muted">${esc(s.name)} · Module ${i + 1}</span></div><a class="btn" href="/lesson/${m.id}">Open</a></div>`;
    }).join("") : `<p class="muted">No lesson found. Try a shorter word.</p>`;
  }
  input.oninput = draw; draw(); input.focus();
}

function badgesView() {
  app.innerHTML = `<h1>🏅 Badges</h1><p>${certBadge("BTech","Course completion","#38bdf8")} ${certBadge("HACK","Hackathon certificate","#f59e0b")} ${certBadge("PRO","Pro Hackathon","#a78bfa")}</p><p class="muted">Level ${level(ME.xp)} · ⭐ ${ME.xp} XP · 🔥 ${ME.streak} day streak</p>
  <div class="badge-grid">${badges().map(([icon, name, how, earned]) => `<div class="badge ${earned ? "" : "locked"}"><div class="icon">${icon}</div><b>${name}</b><br><span class="muted">${how}</span><br>${earned ? "✅ Earned" : "🔒 Locked"}</div>`).join("")}</div>`;
}

function profileView() {
  app.innerHTML = `<h1>👤 Profile & Settings</h1><div class="card" style="max-width:560px">
  <p><b>${esc(ME.user.name)}</b>${masterBadge(ME.user.isMaster)}<br><span class="muted">${esc(ME.user.email)}</span></p>
  ${ME.user.isMaster ? `<p><b>👑 Master ID</b> <span class="muted">— this is the owner account, not a student account. It is shown separately and not counted in Total Users.</span></p>` : ""}
  <p>Level ${level(ME.xp)} · ⭐ ${ME.xp} XP · 🔥 ${ME.streak} day streak</p>
  <div id="profileMsg"></div>
  <label>Your name</label><input id="pName" value="${esc(ME.user.name)}">
  <label>Study pace</label><select id="pPace">
    <option value="1" ${ME.user.paceHours === 1 ? "selected" : ""}>1 hour a day</option>
    <option value="2" ${ME.user.paceHours === 2 ? "selected" : ""}>2 hours a day</option>
    <option value="3" ${ME.user.paceHours === 3 ? "selected" : ""}>3+ hours a day</option></select>
  <button class="btn" id="saveProfile">Save Settings</button>
  <hr style="border-color:var(--border)">
  <h3>Recovery Code</h3><p class="muted">Used to reset password if you forget it. Making a new code cancels the old code.</p>
  <label>Your password (to make a new recovery code)</label><input id="regenPw" type="password">
  <button class="btn secondary" id="regen">Make New Recovery Code</button>
  <hr style="border-color:var(--border)">
  <h3>📧 Email Verification</h3>
  <p class="muted">${ME.user.emailVerified ? "Your email is verified ✅" : ME.user.emailVerificationEnforced ? "Your email is not verified yet." : "Email verification is not set up on the server yet. It will start when the admin adds the email settings."}</p>
  ${!ME.user.emailVerified && ME.user.emailVerificationEnforced ? `<button class="btn secondary" id="resendVerify">Send Verification Code</button>` : ""}
  <hr style="border-color:var(--border)">
  <h3>🔐 Two-Factor Authentication (2FA)</h3>
  <p class="muted">${ME.user.totpEnabled ? "2FA is <b>ON</b> ✅ Login asks for the authenticator app code." : "2FA is OFF. Turn it on for extra safety: login will ask for a 6-digit code from Google Authenticator / Authy."}</p>
  <div id="totpBox"></div>
  ${ME.user.totpEnabled
    ? `<label>Your password (to turn 2FA off)</label><input id="totpPw" type="password"><button class="btn secondary" id="totpDisable">Turn 2FA Off</button>`
    : `<label>Your password (to start 2FA setup)</label><input id="totpPw" type="password"><button class="btn" id="totpSetup">Set Up 2FA</button>`}
  <hr style="border-color:var(--border)">
  <button class="btn secondary" id="logout">Logout</button></div>`;
  const msg = document.getElementById("profileMsg");
  document.getElementById("saveProfile").onclick = async () => {
    ME = { ...ME, ...(await post("/api/settings", { name: document.getElementById("pName").value, paceHours: Number(document.getElementById("pPace").value) })) };
    msg.innerHTML = `<div class="success">Saved ✅</div>`; renderDrawer();
  };
  document.getElementById("regen").onclick = async () => {
    try {
      const r = await post("/api/auth/recovery/regenerate", { password: document.getElementById("regenPw").value });
      msg.innerHTML = `<div class="success">New recovery code: <code>${esc(r.recoveryCode)}</code><br>Save it safely now. Old code will not work.</div>`;
    } catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  const resendBtn = document.getElementById("resendVerify");
  if (resendBtn) resendBtn.onclick = async () => {
    try { const r = await post("/api/auth/email/resend"); msg.innerHTML = `<div class="success">${esc(r.message)}</div>`; route(); }
    catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  const setupBtn = document.getElementById("totpSetup");
  if (setupBtn) setupBtn.onclick = async () => {
    try {
      const r = await post("/api/auth/totp/setup", { password: document.getElementById("totpPw").value });
      document.getElementById("totpBox").innerHTML = `<div class="card">
        <p><b>Step 1:</b> Scan this QR code with Google Authenticator / Authy:</p>
        <div style="background:#fff;display:inline-block;padding:8px;border-radius:8px">${r.qrSvg}</div>
        <p class="muted">Cannot scan? Type this key manually:<br><code>${esc(r.secret)}</code></p>
        <p><b>Step 2:</b> Type the 6-digit code from the app:</p>
        <input id="totpConfirm" inputmode="numeric" autocomplete="one-time-code" placeholder="123456">
        <button class="btn" id="totpEnable">Turn 2FA ON</button><div id="totpMsg"></div></div>`;
      document.getElementById("totpEnable").onclick = async () => {
        try {
          ME = { ...ME, ...(await post("/api/auth/totp/enable", { code: document.getElementById("totpConfirm").value })) };
          msg.innerHTML = `<div class="success">2FA is ON ✅</div>`; profileView();
        } catch (ex) { document.getElementById("totpMsg").innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
      };
    } catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  const disableBtn = document.getElementById("totpDisable");
  if (disableBtn) disableBtn.onclick = async () => {
    try {
      ME = { ...ME, ...(await post("/api/auth/totp/disable", { password: document.getElementById("totpPw").value })) };
      msg.innerHTML = `<div class="success">2FA is OFF.</div>`; profileView();
    } catch (ex) { msg.innerHTML = `<div class="error">${esc(ex.message)}</div>`; }
  };
  document.getElementById("logout").onclick = async () => { await post("/api/auth/logout"); ME = null; CONTENT = PUBLIC_META; renderDrawer(); navigate("/login"); };
}


function videosView(){
  app.innerHTML=`<h1>🎬 Video References</h1><p class="muted">Free videos, 2 per subject. Tap to play here on this page — no need to leave. Read Watch-for first, then watch with notebook.</p>
  <input id="vq" placeholder="Search video or subject"><div id="vlist"></div>`;
  const draw=()=>{const t=document.getElementById("vq").value.toLowerCase();
   document.getElementById("vlist").innerHTML=(CONTENT.videos||[]).filter(v=>!t||(v.title+v.channel+v.module+(CONTENT.subjects.find(s=>s.id===v.subjectId)?.name||"")).toLowerCase().includes(t))
   .map(v=>{const s=CONTENT.subjects.find(x=>x.id===v.subjectId);return `<div class="card" style="margin:12px 0">${videoEmbed(v)}<h3>${s?s.icon:""} ${esc(v.title)}</h3><p class="muted">${esc(s?.name||"")} · ${esc(v.module)} · ${esc(v.channel)}</p><p><b>Watch for:</b> ${esc(v.watchFor.replace(/^Watch for: /,""))}</p></div>`}).join("")||"<p>No video found.</p>"};
  document.getElementById("vq").oninput=draw;draw();
}
function mockView(){
  let questions=[],answers=[],attemptId=null,seen=JSON.parse(sessionStorage.getItem("mockSeen")||"[]");
  app.innerHTML=`<h1>📄 Mock Test — CIE + SEE Style</h1>
  <div class="card"><p><b>Practice mock only.</b> These are practice questions in CIE+SEE style, <b>not real previous papers</b>.</p>
  <p>Hard questions — application and calculation. Take your time.</p><p>All Subjects: 20 questions · One subject: 8 questions (CIE style) · Pass = <b>80%</b> · Fresh questions on retry · +100 XP once a day per type when you pass</p>
  <label>Choose</label><select id="mockSubject"><option value="">All Subjects (SEE style)</option>${CONTENT.subjects.map(s=>`<option value="${s.id}">${s.icon} ${esc(s.name)} (CIE style)</option>`).join("")}</select>
  <button class="btn" id="mockStart">Start Mock Test</button><div id="mockMsg"></div></div><div id="mockBox"></div>`;
  document.getElementById("mockStart").onclick=async()=>{
    const subjectId=document.getElementById("mockSubject").value;
    const r=await post("/api/mock/start",{subjectId:subjectId||undefined,exclude:seen});
    attemptId=r.attemptId;questions=r.questions;answers=new Array(questions.length).fill(null);
    seen=[...seen,...questions.map(q=>q.subjectId+":"+q.qIndex)];sessionStorage.setItem("mockSeen",JSON.stringify(seen.slice(-40)));
    drawMock();
  };
  function drawMock(results){
    document.getElementById("mockBox").innerHTML=questions.map((q,qi)=>`<div class="card" style="margin:12px 0"><span class="pill">${esc(q.subjectName)}</span><br><b>Q${qi+1}. ${esc(q.q)}</b>
    ${q.options.map((o,oi)=>`<button class="option ${answers[qi]===oi?"selected":""} ${results?(results[qi].answer===oi?"correct":answers[qi]===oi?"wrong":""):""}" data-q="${qi}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}
    ${results?`<p>${results[qi].correct?"✅ Correct":"❌ Wrong"} — ${esc(results[qi].explain||"")}</p>`:""}</div>`).join("")
    +(questions.length&&!results?`<button class="btn good" id="mockSubmit">Submit Mock</button>`:"")
    +(results?`<button class="btn" onclick="navigate('/mock')">Retry — Fresh Questions</button>`:"");
    document.querySelectorAll("#mockBox .option").forEach(b=>b.onclick=()=>{if(!results){answers[+b.dataset.q]=+b.dataset.o;drawMock()}});
    const sub=document.getElementById("mockSubmit");
    if(sub)sub.onclick=async()=>{
      if(answers.includes(null)){document.getElementById("mockMsg").innerHTML=`<div class="error">Answer all questions first.</div>`;return}
      const r=await post("/api/mock/submit",{attemptId,items:answers.map((choice)=>({choice}))});
      ME={...ME,...r};renderDrawer();
      document.getElementById("mockMsg").innerHTML=`<div class="${r.passed?"success":"error"}">Score <b>${r.score}/${r.total} (${r.percent}%)</b> — ${r.passed?"🎉 PASS (80%+) +100 XP":"Not pass yet. Need 80%. Revise wrong answers, retry fresh questions."}</div>`;
      drawMock(r.results);window.scrollTo(0,0);
    };
  }
}

function pyqView(){
  let questions=[],answers=[],attemptId=null,seen=JSON.parse(sessionStorage.getItem("pyqSeen")||"[]");
  app.innerHTML=`<h1>📚 PYQ — Previous Year Question Papers</h1>
  <div class="card"><p><b>Real RVU papers</b> below open on <b>MNEMOS-ZERO</b>, a <b>student-run archive (not official RV University site)</b>. Papers are from earlier semesters/schemes, so check your course code. <a target="_blank" rel="noopener" href="${CONTENT.pyqArchive}">Open full Sem 2 archive ↗</a> Each paper button opens the archive search for that exact paper — tap the one result to open it.</p></div>
  ${CONTENT.subjects.map(s=>`<h2>${s.icon} ${esc(s.name)}</h2><div class="grid">${(CONTENT.pyqLinks||[]).filter(p=>p.subjectId===s.id).map(p=>`<div class="card"><span class="pill">${esc(p.exam)}</span><h3>${esc(p.title)}</h3><a class="btn" target="_blank" rel="noopener" href="${p.url}">Open Real Paper ↗</a></div>`).join("")||"<p class=muted>No real paper found yet for this subject in archive.</p>"}</div>`).join("")}
  <h2 style="margin-top:28px">✍️ PYQ-Style Practice (80% Pass)</h2>
  <div class="card"><p>Practice questions written from topics seen in real RVU papers above. <b>These practice questions are not real papers.</b> Hard exam-level questions — application and calculation, take your time. Answers + simple explanation after submit. All Subjects: 20 questions · One subject: 6 questions. Fresh questions on retry. +100 XP once a day per type when you pass.</p>
  <label>Choose</label><select id="pyqSubject"><option value="">All Subjects</option>${CONTENT.subjects.map(s=>`<option value="${s.id}">${s.icon} ${esc(s.name)}</option>`).join("")}</select>
  <button class="btn" id="pyqStart">Start PYQ Practice</button><div id="pyqMsg"></div></div><div id="pyqBox"></div>`;
  document.getElementById("pyqStart").onclick=async()=>{
    const subjectId=document.getElementById("pyqSubject").value;
    const r=await post("/api/pyq/start",{subjectId:subjectId||undefined,exclude:seen});
    attemptId=r.attemptId;questions=r.questions;answers=new Array(questions.length).fill(null);
    seen=[...seen,...questions.map(q=>String(q.qIndex))];sessionStorage.setItem("pyqSeen",JSON.stringify(seen.slice(-36)));
    drawPyq();document.getElementById("pyqBox").scrollIntoView();
  };
  function drawPyq(results){
    document.getElementById("pyqBox").innerHTML=questions.map((q,qi)=>`<div class="card" style="margin:12px 0"><span class="pill">${esc(q.subjectName)}</span><br><b>Q${qi+1}. ${esc(q.q)}</b>
    ${q.options.map((o,oi)=>`<button class="option ${answers[qi]===oi?"selected":""} ${results?(results[qi].answer===oi?"correct":answers[qi]===oi?"wrong":""):""}" data-q="${qi}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}
    ${results?`<p>${results[qi].correct?"✅ Correct":"❌ Wrong"} — ${esc(results[qi].explain||"")}</p>`:""}</div>`).join("")
    +(questions.length&&!results?`<button class="btn good" id="pyqSubmit">Submit PYQ Practice</button>`:"")
    +(results?`<button class="btn" onclick="navigate('/pyq')">Retry — Fresh Questions</button>`:"");
    document.querySelectorAll("#pyqBox .option").forEach(b=>b.onclick=()=>{if(!results){answers[+b.dataset.q]=+b.dataset.o;drawPyq()}});
    const sub=document.getElementById("pyqSubmit");
    if(sub)sub.onclick=async()=>{
      if(answers.includes(null)){document.getElementById("pyqMsg").innerHTML=`<div class="error">Answer all questions first.</div>`;return}
      const r=await post("/api/pyq/submit",{attemptId,items:answers.map((choice)=>({choice}))});
      ME={...ME,...r};renderDrawer();
      document.getElementById("pyqMsg").innerHTML=`<div class="${r.passed?"success":"error"}">Score <b>${r.score}/${r.total} (${r.percent}%)</b> — ${r.passed?"🎉 PASS (80%+) +100 XP":"Not pass yet. Need 80%. Revise wrong answers, retry fresh."}</div>`;
      drawPyq(r.results);window.scrollTo(0,0);
    };
  }
}


function referencesHtml(s){
  const r=(CONTENT.references||{})[s.id]||{};
  const item=(b)=>{const t=typeof b==="string"?b:b.title;const link=typeof b==="string"?null:b.link;const type=typeof b==="string"?null:b.linkType;
    return `<li>${esc(t)}<br>${link?`<a class="btn secondary" target="_blank" rel="noopener noreferrer" href="${esc(link)}">${type==="Free PDF"?"📄 Free PDF":type==="Library"?"🏛️ Library":"🏢 Publisher"} ↗</a>`:`<span class="muted">🔍 Search in college library</span>`}</li>`;};
  const list=(arr)=>arr&&arr.length?`<ol>${arr.map(item).join("")}</ol>`:`<p class="muted">Not listed in syllabus PDF.</p>`;
  return `<h3>📕 Text Books</h3>${list(r.textBooks)}<h3>📗 Reference Books</h3>${list(r.referenceBooks)}${r.note?`<p class="muted">${esc(r.note)}</p>`:""}`;
}
function referencesView(){
  app.innerHTML=`<h1>📖 Textbook References</h1>
  <p class="muted">Text Books + Reference Books exactly as listed in the shared RVU syllabus PDFs. Links are legal only: 📄 Free PDF (author/publisher free), 🏢 Publisher page, or 🏛️ Library record. No pirated PDFs. If no legal link was verified, it says Search in college library.</p>
  ${CONTENT.subjects.map(s=>`<div class="card" style="margin:12px 0"><h2>${s.icon} ${esc(s.name)} <span class="muted">(${esc(s.code)})</span></h2>${referencesHtml(s)}</div>`).join("")}`;
}
function labsView(subjectId){
  const labs=CONTENT.labs||[];
  const labSubjects=CONTENT.subjects.filter(s=>labs.some(l=>l.subjectId===s.id));
  const done=new Set((ME.labsDone||[]).filter(id=>labs.some(l=>l.id===id)));
  const shown=subjectId?labs.filter(l=>l.subjectId===subjectId):labs;
  app.innerHTML=`<h1>🧪 Labs & Practicals</h1>
  <p class="muted">Required lab subjects only: Data Structures, DBMS, Operating Systems, Digital Circuits. Exact lab list from shared RVU Semester II syllabus PDF. All open, no lock. Open a lab: <b>left side question, right side compiler</b> (like LeetCode). Full program given — change or add at least 2 real code lines with your test values/logic (comments do not count), keep task values correct, Run / Check. Steps AND output/values are checked. Pass = complete +30 XP once. <b>${done.size}/${labs.length} done</b></p>
  <p><a class="btn ${!subjectId?"":"secondary"}" href="/labs">All Lab Subjects (${labs.length})</a>
  ${labSubjects.map(s=>`<a class="btn ${subjectId===s.id?"":"secondary"}" href="/labs/${s.id}">${s.icon} ${esc(s.name)} (${labs.filter(l=>l.subjectId===s.id).length})</a>`).join("")}</p>
  ${labSubjects.filter(s=>!subjectId||s.id===subjectId).map(s=>`
    <h2>${s.icon} ${esc(s.name)} <span class="muted">(${s.code} · ${labs.filter(l=>l.subjectId===s.id).length} labs)</span></h2>
    <div class="grid">${shown.filter(l=>l.subjectId===s.id).map(l=>`<div class="card">
      <span class="pill">${esc(l.kind)} ${l.number}</span> <span class="pill">${esc(l.language||"")}</span> ${difficultySignal(moduleLevel((l.number||1)-1))} ${done.has(l.id)?'<span class="pill">✅ Completed</span>':''}
      <h3>${esc(l.title)}</h3>
      <p class="muted">Aim, algorithm, full program, sample input/output, viva + compiler.</p>
      <a class="btn good" href="/lab/${esc(l.id)}">▶ Open Lab — Question + Compiler</a>
    </div>`).join("")}</div>`).join("")}`;
}
function labDetailView(id){
  const l=(CONTENT.labs||[]).find(x=>x.id===id); if(!l)return notFound();
  const done=(ME.labsDone||[]).includes(l.id);
  const labs=CONTENT.labs||[]; const idx=labs.findIndex(x=>x.id===id);
  const prev=labs[idx-1], next=labs[idx+1];
  app.innerHTML=`<p><a href="/labs/${esc(l.subjectId)}">← ${esc(l.subjectName)} Labs</a>
  ${prev?` · <a href="/lab/${esc(prev.id)}">← Prev Lab</a>`:""} ${next?` · <a href="/lab/${esc(next.id)}">Next Lab →</a>`:""}</p>
  <div class="lab-split">
    <section class="lab-left card">
      <span class="pill">${esc(l.kind)} ${l.number}</span> <span class="pill">${esc(l.subjectName)} ${esc(l.code)}</span> ${difficultySignal(moduleLevel((l.number||1)-1))} ${done?'<span class="pill">✅ Completed</span>':''}
      <h1 class="lab-title">${esc(l.title)}</h1>
      <h3>🎯 Aim / Question</h3><p>${esc(l.aim)}</p>
      <p><b>Task:</b> ${esc(l.terminal.task)}</p>
      <h3>🧭 Algorithm (step by step)</h3><ol>${(l.algorithm||l.steps).map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
      <h3>📥 Sample Input</h3><pre class="lab-io">${esc(l.sampleInput||"—")}</pre>
      <h3>📤 Sample Output</h3><pre class="lab-io">${esc(l.sampleOutput||l.expected)}</pre>
      <h3>📖 Explanation (line groups, simple English)</h3><ul>${(l.explanation||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
      <details><summary>💡 Hint</summary><p>${esc(l.terminal.hint)}</p></details>
      <h3>🎤 Viva Q&A</h3>${l.viva.map(v=>`<details><summary>${esc(v.q)}</summary><p>${esc(v.a)}</p></details>`).join("")}
      <p><button class="btn ${done?"secondary":"good"}" id="labComplete">${done?"✅ Completed (tap to undo)":"I did this lab offline — Mark Complete (+30 XP)"}</button></p>
      <p class="muted">Offline mark is for lab work done in college/your own compiler. Checker pass on the right is verified here.</p>
    </section>
    <section class="lab-right">
      <div class="terminal lab-terminal">
        <div class="term-head">${esc(ME.user.name.split(" ")[0].toLowerCase())}@btech-lab:~$ lab ${esc(l.id)} · ${esc(l.language||"")}</div>
        <div class="lab-toolbar">
          <button class="btn secondary" id="labCopy">📋 Copy Full Program</button>
          <button class="btn secondary" id="labReset">↺ Reset Program</button>
          <button class="btn good" id="labRun">▶ Run / Check</button>
        </div>
        <textarea rows="30" spellcheck="false" id="labCode" aria-label="Lab compiler editor">${esc(l.terminal.starter)}</textarea>
      </div>
      <div class="lab-console"><h3>🖥️ Output Console</h3>
        <pre class="lab-io" id="labOutput">Sample output (given values):
${esc(l.sampleOutput||l.expected)}

Expected output: ${esc(l.terminal.expected)}

Change or add at least 2 real code lines with your test values/logic, then press ▶ Run / Check. Comments, renaming and whitespace do not count. Keep the task values correct.
Steps AND output/values are checked. Code is not run on a real server.</pre>
        <div id="labMsg"></div>
      </div>
    </section>
  </div>`;
  const box=document.getElementById("labCode"), msg=document.getElementById("labMsg"), out=document.getElementById("labOutput");
  document.getElementById("labReset").onclick=()=>{box.value=l.terminal.starter;msg.innerHTML="";};
  document.getElementById("labCopy").onclick=async()=>{try{await navigator.clipboard.writeText(box.value);msg.innerHTML='<div class="success">Program copied ✅ Paste in your record / compiler.</div>';}catch{box.select();msg.innerHTML='<div class="success">Selected — press Ctrl+C to copy.</div>';}};
  document.getElementById("labRun").onclick=async()=>{
    const b=document.getElementById("labRun"); b.disabled=true; out.textContent="Running checks...";
    try{
      const r=await post("/api/labs/check",{labId:l.id,code:box.value});
      ME={...ME,...r};renderDrawer();
      out.textContent=(r.passed?"✅ PASS — Lab complete +30 XP (once)\n\n":"❌ Not yet — fix ❌ steps below\n\n")+r.checks.map(x=>(x.ok?"✅ ":"❌ ")+x.label).join("\n")+"\n\nYour output: "+(r.output??"no output")+"\nExpected output: "+r.expected+"\n\nSample output (given values):\n"+(l.sampleOutput||l.expected);
      msg.innerHTML=`<div class="${r.passed?"success":"error"}">${esc(r.hint)}</div>`;
      if(r.passed){const mb=document.getElementById("labComplete");mb.textContent="✅ Completed (tap to undo)";}
    }catch(e){out.textContent="Error: "+e.message;}
    b.disabled=false;
  };
  document.getElementById("labComplete").onclick=async()=>{
    try{ME={...ME,...(await post("/api/labs/complete",{labId:l.id,done:!((ME.labsDone||[]).includes(l.id))}))};renderDrawer();route();}
    catch(e){msg.innerHTML=`<div class="error">${esc(e.message)}</div>`;}
  };
}
function codingView(){
  const list=CONTENT.coding||[];
  app.innerHTML=`<h1>💻 Coding Practice Terminal</h1><p class="muted">Code steps AND output are checked. Wrong values will not pass, and comments do not count. +40 XP per challenge, once.</p>
  <div class="grid">${list.map(c=>`<div class="card"><span class="pill">${esc(c.track)}</span> ${difficultySignal("Intermediate")}<h3>${esc(c.title)} ${(ME.codeDone||[]).includes(c.id)?"✅":""}</h3><p>${esc(c.task)}</p><a class="btn" href="/coding/${c.id}">Open Terminal</a></div>`).join("")}</div>`;
}
function codingOneView(id){
  const c=(CONTENT.coding||[]).find(x=>x.id===id); if(!c)return notFound();
  app.innerHTML=`<p><a href="/coding">← Coding Practice</a></p><h1>💻 ${esc(c.title)}</h1>
  <div class="card"><span class="pill">${esc(c.track)}</span><p><b>Task:</b> ${esc(c.task)}</p>
  <details><summary>💡 Hint (step by step)</summary><p>${esc(c.hint)}</p></details>
  <p class="muted">Expected output: <code>${esc(c.expected)}</code></p>
  <p class="muted">Code steps AND output are checked. Wrong values will not pass, and comments do not count.</p>
  <div class="terminal"><div class="term-head">${esc(ME.user.name.split(" ")[0].toLowerCase())}@btech-lab:~$ practice ${esc(c.id)}</div>
  <textarea id="codeBox" rows="10" spellcheck="false">${esc(c.starter)}</textarea></div>
  <button class="btn good" id="checkCode">▶ Check My Code</button><div id="codeMsg"></div></div>`;
  document.getElementById("checkCode").onclick=async()=>{
    const r=await post("/api/code/check",{challengeId:c.id,code:document.getElementById("codeBox").value});
    ME={...ME,...r};renderDrawer();
    document.getElementById("codeMsg").innerHTML=`<div class="${r.passed?"success":"error"}">${r.passed?"🎉 Passed!":"Not yet."} ${esc(r.hint)}<ul>${r.checks.map(x=>`<li>${x.ok?"✅":"❌"} ${esc(x.label)}</li>`).join("")}</ul>Your output: <code>${esc(r.output ?? "no output")}</code><br>Expected output: <code>${esc(r.expected)}</code></div>`;
  };
}
function formulaView(){
  wakeServer();
  const labs=CONTENT.labs||[];
  app.innerHTML=`<h1>🧮 Linear Algebra Formula Sheet</h1>
  <div class="card">${(CONTENT.formulas||[]).map(([n,f])=>`<div class="concept"><b>${esc(n)}</b><br><code>${esc(f)}</code></div>`).join("")}</div>
  <h2>📚 Subject Notes PDF — separate for each subject</h2>
  <p class="muted">Standard A4 notes in simple English: cover page, contents with page numbers, 5 modules in fixed order (summary, key points, example, worked answer, exam tips, practice). Lab programs only in that subject's PDF if it is a lab subject. Formula sheet only in Linear Algebra notes. Download only the subject you need.</p>
  <div class="grid">${CONTENT.subjects.map(s=>{const lc=labs.filter(l=>l.subjectId===s.id).length;return `<div class="card">
    <span class="pill">${esc(s.code)}</span>${lc?` <span class="pill">${lc} labs</span>`:""}
    <h3>${s.icon} ${esc(s.name)}</h3>
    <p class="muted">${s.modules.length} modules${lc?` + ${lc} lab programs`:""} + textbook references${s.id==="linear-algebra"?" + formula sheet":""}</p>
    <a class="btn good" href="/api/notes/${s.id}.pdf" data-notes-download data-filename="btech-hons-rvu-${s.id}-notes.pdf">⬇ Download ${esc(s.name)} Notes PDF</a>
  </div>`;}).join("")}</div>`;
}
// AI Tutor floating
let tutorOpen=false, tutorModeLabel="🤖 Tutor ready";
function renderTutor(){
  let el=document.getElementById("tutorRoot");
  if(!el){el=document.createElement("div");el.id="tutorRoot";document.body.appendChild(el)}
  el.innerHTML=`<button id="tutorBtn" class="tutor-btn" aria-label="AI Tutor">🤖 Tutor</button>
  ${tutorOpen?`<div class="tutor-panel"><div class="tutor-head"><b>🤖 AI Tutor — Simple English</b><span id="tutorMode" class="pill">${tutorModeLabel}</span><button id="tutorClose">✕</button></div>
  <div id="tutorLog" class="tutor-log"><p class="muted">Ask any Semester II doubt. Example: What is eigenvalue? ${ME?"":"Please login first to use tutor."}</p></div>
  <div>${["What is eigenvalue?","Stack vs queue","Explain normalization","What is deadlock?"].map(q=>`<button class="btn secondary tutor-chip">${q}</button>`).join("")}</div>
  <input id="tutorInput" placeholder="Type your doubt..."><button class="btn" id="tutorSend" style="width:100%">Ask Tutor</button>
  <p class="muted" style="font-size:13px">Limit 30 questions/day. ${ME?`Used today: ${ME.tutorUsedToday||0}`:""}</p></div>`:""}`;
  document.getElementById("tutorBtn").onclick=()=>{tutorOpen=!tutorOpen;renderTutor()};
  if(!tutorOpen)return;
  document.getElementById("tutorClose").onclick=()=>{tutorOpen=false;renderTutor()};
  const ask=async(q)=>{
    const log=document.getElementById("tutorLog");
    if(!ME){log.innerHTML+=`<p class="error">Please login first.</p>`;return}
    log.innerHTML+=`<p><b>You:</b> ${esc(q)}</p><p class="muted">Thinking...</p>`;
    try{const r=await post("/api/tutor",{question:q});
      tutorModeLabel=r.mode==="gemini"?"✨ AI live":"📚 Offline tutor";
      document.getElementById("tutorMode").textContent=tutorModeLabel;
      log.lastElementChild.innerHTML=`<b>Tutor:</b> ${esc(r.answer).replace(/\n/g,"<br>")}`;
      if(ME)ME.tutorUsedToday=r.usedToday;
    }catch(e){log.lastElementChild.innerHTML=`<span class="error">${esc(e.message)}</span>`}
    log.scrollTop=log.scrollHeight;
  };
  document.getElementById("tutorSend").onclick=()=>{const v=document.getElementById("tutorInput").value.trim();if(v)ask(v)};
  document.getElementById("tutorInput").onkeydown=e=>{if(e.key==="Enter")document.getElementById("tutorSend").click()};
  document.querySelectorAll(".tutor-chip").forEach(b=>b.onclick=()=>ask(b.textContent));
}


function adminView(){
  if(!ME?.user?.isAdmin){
    app.innerHTML=`<div class="card"><h2>🛡️ Admin access only</h2><p class="muted">This page is only for the admin login.</p><a class="btn" href="/">Go Home</a></div>`;
    return;
  }
  app.innerHTML=`<h1>${ME.user.isMaster ? "👑 Master ID" : "🛡️ Admin"} — Registered Users</h1><p class="muted">Loading users...</p>`;
  api("/api/admin/users").then((data)=>{
    let query="", sortKey="joinedAt", sortDir=1;
    let resetEmail=ME.user.email||"", resetMode="pro", resetMsg="";
    const fmt=(v)=>v?new Date(v).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}):"—";
    const visible=()=>{
      const q=query.trim().toLowerCase();
      return data.users.filter(u=>!q||(u.name+" "+u.email).toLowerCase().includes(q))
        .sort((a,b)=>{
          const x=a[sortKey], y=b[sortKey];
          const cmp=typeof x==="number" ? x-y : String(x||"").localeCompare(String(y||""));
          return cmp*sortDir;
        });
    };
    const draw=()=>{
      const users=visible();
      const arrow=(k)=>sortKey===k?(sortDir===1?" ↑":" ↓"):"";
      const students=data.users.filter(u=>!u.isMaster);
      const masters=data.users.filter(u=>u.isMaster);
      app.innerHTML=`<h1>${ME.user.isMaster ? "👑 Master ID" : "🛡️ Admin"} — Registered Users</h1>
      <div class="grid">
        <div class="card"><h3>👥 Total Users</h3><p style="font-size:30px;margin:4px 0"><b>${data.totalUsers}</b></p><p class="muted">Students only — 👑 Master ID is not counted</p></div>
        <div class="card"><h3>👑 Master ID</h3><p style="font-size:20px;margin:4px 0"><b>${masters.length?masters.map(u=>esc(u.name)).join(", "):"—"}</b></p><p class="muted">Owner account, shown separately from students</p></div>
        <div class="card"><h3>📚 Lessons Done (students)</h3><p style="font-size:30px;margin:4px 0"><b>${students.reduce((a,u)=>a+u.lessonsDone,0)}</b></p><p class="muted">${data.totalLessons} lessons per student</p></div>
        <div class="card"><h3>🧪 Labs Done (students)</h3><p style="font-size:30px;margin:4px 0"><b>${students.reduce((a,u)=>a+u.labsDone,0)}</b></p><p class="muted">${data.totalLabs} labs per student</p></div>
      </div>
      <div class="card" style="margin-top:14px">
        <h3>🏆 Reset Hackathon Attempt (admin only)</h3>
        <p class="muted">Use this if a student started a scored attempt by mistake or only for checking. It deletes this week's scored attempt, removes the leaderboard entry and its XP, and the student can start one fresh scored try. Students cannot reset themselves.</p>
        <label>Student email</label>
        <input id="hackResetEmail" placeholder="student email" value="${esc(resetEmail)}" autocomplete="off">
        <label>Hackathon</label>
        <select id="hackResetMode">
          <option value="pro" ${resetMode==="pro"?"selected":""}>💎 Pro Hackathon</option>
          <option value="weekly" ${resetMode==="weekly"?"selected":""}>⚡ Weekly Hackathon</option>
        </select>
        <button class="btn" id="hackResetBtn">Reset this week's attempt</button>
        <div id="hackResetMsg">${resetMsg}</div>
      </div>
      <div class="card" style="margin-top:14px">
        <label>Search name or email</label>
        <input id="adminSearch" placeholder="Type name or email" value="${esc(query)}">
        <button class="btn good" id="adminCsv">⬇ Export CSV (${users.length} shown)</button>
        <span class="muted">Tap a column heading to sort. Passwords are never shown.</span>
        <div class="admin-table-wrap"><table class="admin-table">
          <thead><tr>
            ${[["name","Name"],["email","Email"],["joinedAt","Joined"],["lastActivityAt","Last Activity"],["xp","XP"],["lessonsDone","Lessons"],["labsDone","Labs"],["streak","Streak"]].map(([k,label])=>`<th><button class="admin-sort" data-sort="${k}">${label}${arrow(k)}</button></th>`).join("")}
          </tr></thead>
          <tbody>${users.map(u=>`<tr${u.isMaster?' class="master-row"':""}>
            <td><b>${esc(u.name)}</b>${masterBadge(u.isMaster)}</td><td>${esc(u.email)}</td><td>${fmt(u.joinedAt)}</td><td>${fmt(u.lastActivityAt)}</td>
            <td>⭐ ${u.xp}</td><td>${u.lessonsDone}/${data.totalLessons}</td><td>${u.labsDone}/${data.totalLabs}</td><td>🔥 ${u.streak}</td>
          </tr>`).join("")||`<tr><td colspan="8" class="muted">No user found.</td></tr>`}</tbody>
        </table></div>
      </div>`;
      const input=document.getElementById("adminSearch");
      input.oninput=()=>{query=input.value;const pos=input.selectionStart;draw();const next=document.getElementById("adminSearch");next.focus();next.setSelectionRange(pos,pos);};
      document.querySelectorAll(".admin-sort").forEach(b=>b.onclick=()=>{
        if(sortKey===b.dataset.sort)sortDir*=-1;else{sortKey=b.dataset.sort;sortDir=1;}
        draw();
      });
      document.getElementById("adminCsv").onclick=()=>{
        const cell=(v)=>{let t=String(v??"");if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
        const csv=["Name,Email,Joined,Last Activity,XP,Lessons Done,Labs Done,Streak (days),Role",
          ...users.map(u=>[u.name,u.email,u.joinedAt,u.lastActivityAt,u.xp,u.lessonsDone,u.labsDone,u.streak,u.isMaster?"Master ID":"Student"].map(cell).join(","))].join("\r\n");
        const a=document.createElement("a");
        a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
        a.download="btech-hons-rvu-users.csv";a.click();URL.revokeObjectURL(a.href);
      };
      const resetEmailInput=document.getElementById("hackResetEmail");
      const resetModeSelect=document.getElementById("hackResetMode");
      resetEmailInput.oninput=()=>{resetEmail=resetEmailInput.value;};
      resetModeSelect.onchange=()=>{resetMode=resetModeSelect.value;};
      document.getElementById("hackResetBtn").onclick=async()=>{
        resetEmail=resetEmailInput.value.trim(); resetMode=resetModeSelect.value;
        const label=resetMode==="pro"?"Pro":"Weekly";
        if(!confirm(`Reset ${label} Hackathon scored attempt for ${resetEmail} for this week? The attempt, leaderboard entry and its XP will be removed.`))return;
        try{
          const r=await post("/api/admin/hackathon/reset",{email:resetEmail,mode:resetMode});
          resetMsg=`<div class="success">✅ ${esc(r.message)}</div>`;
        }catch(e){ resetMsg=`<div class="error">${esc(e.message)}</div>`; }
        draw();
      };
    };
    draw();
  }).catch((e)=>{
    app.innerHTML=`<div class="error">Could not load admin users. ${esc(e.message)}</div><a class="btn" href="/">Go Home</a>`;
  });
}

// ---- Hackathons (Weekly + Pro) ----
let hackTimer = null;
function clearHackTimer() { if (hackTimer) { clearInterval(hackTimer); hackTimer = null; } }
function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return (h ? h + ":" : "") + mm + ":" + String(s).padStart(2, "0");
}
function lbHtml(title, data) {
  if (!data) return "";
  const rows = (data.top || []).map((r) =>
    `<tr${r.isYou ? ' class="lb-you"' : ""}><td>${r.rank}</td><td><b>${esc(r.name)}</b>${masterBadge(r.isMaster)}${r.isYou ? " (You)" : ""}</td><td>${r.score}/1000</td><td>${fmtClock(r.elapsedSec || 0)}</td></tr>`).join("");
  return `<div class="card" style="margin:12px 0"><h3>${esc(title)}</h3>
  ${rows ? `<div class="lb-wrap"><table class="lb-table"><thead><tr><th>Rank</th><th>Name</th><th>Score</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table></div>`
    : `<p class="muted">No scored attempts yet this week. Be the first!</p>`}
  ${data.own ? `<p>Your rank: <b>#${data.own.rank}</b> of ${data.own.totalPlayers} · Score <b>${data.own.score}/1000</b> · Time ${fmtClock(data.own.elapsedSec || 0)}</p>`
    : `<p class="muted">You have no scored attempt yet.</p>`}</div>`;
}
async function hackathonView() {
  clearHackTimer();
  app.innerHTML = `<h1>🏆 Hackathons</h1><p class="muted">Loading hackathons...</p>`;
  let status, lbWeekly, lbPro;
  try {
    [status, lbWeekly, lbPro] = await Promise.all([
      api("/api/hackathon/status"),
      api("/api/hackathon/leaderboard?mode=weekly"),
      api("/api/hackathon/leaderboard?mode=pro"),
    ]);
  } catch (e) {
    app.innerHTML = `<h1>🏆 Hackathons</h1><div class="error">Could not load. ${esc(e.message)}</div>`;
    return;
  }
  const modeCard = (mode, title, lines, st, extra = "") => {
    const btn = st.inProgress ? `▶ Resume ${title} — timer is running!`
      : st.scoredDone ? `Practice Try — not scored`
      : `▶ Start ${title} (scored)`;
    const stateLine = st.inProgress ? `<p class="error">⏳ Your scored attempt is in progress. Timer keeps running even if you leave this page. Resume now!</p>`
      : st.scoredDone ? `<p class="success">✅ Scored attempt done this week: <b>${st.score}/1000</b> (${st.correct} correct). Practice try after that does not change score, XP or leaderboard.</p>`
      : `<p>One scored try every week. New hackathon every Monday 00:00 IST.</p>`;
    return `<div class="card" style="margin:12px 0"><h2>${title}</h2><p>${difficultySignal(mode==="pro"?"Advanced":"Intermediate")} ${certBadge(mode==="pro"?"PRO":"WEEKLY","Hackathon certificate",mode==="pro"?"#a78bfa":"#f59e0b")}</p>${lines}${stateLine}
    <p class="muted">Your best score (all weeks): <b>${st.bestScore}/1000</b></p>${extra}
    <button class="btn good" id="hackStart-${mode}">${btn}</button><div id="hackMsg-${mode}"></div></div>`;
  };
  app.innerHTML = `<h1>🏆 Hackathons</h1>
  <div class="card"><h3>📋 Simple rules</h3>
  <ul>
    <li><b>One scored try every week</b> for Weekly and one for Pro. Practice try after that — practice does not change score, XP or leaderboard.</li>
    <li>New hackathon every <b>Monday 00:00 IST</b>. Same Weekly questions for all students in that week.</li>
    <li>Timer starts when you tap Start and keeps running if you leave the page. Page auto-submits when time finishes.</li>
    <li>Submit before time ends. Late submit is scored as <b>time-up</b> with answers received, no speed bonus.</li>
    <li>XP once per week: 800+ score = 200 XP, 600+ = 150 XP, 400+ = 100 XP, finishing = 50 XP.</li>
  </ul></div>
  ${modeCard("weekly", "⚡ Weekly Hackathon",
    `<p><b>20 hard questions · 30 minutes · Score /1000</b></p>
     <p>2 questions from every subject (Hard Quiz + PYQ-style). 40 points per correct answer (800) + speed bonus up to 200 if at least half are correct.</p>`,
    status.weekly)}
  ${modeCard("pro", "💎 Pro Hackathon",
    `<p><b>12 practical challenges · Score /1000</b></p>
     <p>Data Structures code, DBMS SQL, OS calculations, Digital Circuits, Linear Algebra, debug/scenario. <b>Code/SQL editor starts blank — write your program from scratch.</b> Code is checked by steps and values — code is not run on a real server. Hint costs ${status.hintCost} points. Check button: ${status.checkLimit} checks per challenge. Expected answers show after final submit.</p>`,
    status.pro,
    status.pro.inProgress ? "" : `<label>Choose your time</label>
    <select id="proDuration"><option value="45">45 minutes</option><option value="120">2 hours</option><option value="240">4 hours</option></select>`)}
  ${ME?.user?.isAdmin ? `<div class="card" style="margin:12px 0"><h3>${ME.user.isMaster ? "👑 Master ID" : "🛡️ Admin"}: Reset my attempt</h3>
    <p class="muted">Only you (${ME.user.isMaster ? "👑 Master ID" : "admin"}) can see this. Use it if you started a scored attempt only for checking. It deletes your this-week scored attempt, leaderboard entry and its XP, so you can start one fresh scored try. For another student, use the ${ME.user.isMaster ? "Master ID" : "Admin"} page → Reset Hackathon Attempt.</p>
    <button class="btn secondary" id="hackResetOwn-pro">Reset my Pro attempt</button>
    <button class="btn secondary" id="hackResetOwn-weekly">Reset my Weekly attempt</button>
    <div id="hackResetOwnMsg"></div></div>` : ""}
  <h2>⚡ Weekly Leaderboard — this week (${esc(status.weekKey)})</h2>
  ${lbHtml("This week — top 20", lbWeekly.week)}
  ${lbHtml(lbWeekly.allTime.label, lbWeekly.allTime)}
  <h2>💎 Pro Leaderboard — this week (${esc(status.weekKey)})</h2>
  ${lbHtml("This week — top 20", lbPro.week)}
  ${lbHtml(lbPro.allTime.label, lbPro.allTime)}`;
  const start = async (mode) => {
    const msg = document.getElementById("hackMsg-" + mode);
    const btn = document.getElementById("hackStart-" + mode);
    btn.disabled = true;
    try {
      const body = { mode };
      if (mode === "pro") {
        const sel = document.getElementById("proDuration");
        body.durationMin = sel ? Number(sel.value) : 45;
      }
      const r = await post("/api/hackathon/start", body);
      drawHackAttempt(r);
    } catch (e) { msg.innerHTML = `<div class="error">${esc(e.message)}</div>`; btn.disabled = false; }
  };
  document.getElementById("hackStart-weekly").onclick = () => start("weekly");
  document.getElementById("hackStart-pro").onclick = () => start("pro");
  if (ME?.user?.isAdmin) {
    const resetOwn = async (mode) => {
      const label = mode === "pro" ? "Pro" : "Weekly";
      if (!confirm(`Reset your ${label} Hackathon scored attempt for this week? The attempt, leaderboard entry and its XP will be removed.`)) return;
      const msg = document.getElementById("hackResetOwnMsg");
      try {
        const r = await post("/api/admin/hackathon/reset", { email: ME.user.email, mode });
        msg.innerHTML = `<div class="success">✅ ${esc(r.message)} Refreshing...</div>`;
        setTimeout(() => hackathonView(), 800);
      } catch (e) { msg.innerHTML = `<div class="error">${esc(e.message)}</div>`; }
    };
    document.getElementById("hackResetOwn-pro").onclick = () => resetOwn("pro");
    document.getElementById("hackResetOwn-weekly").onclick = () => resetOwn("weekly");
  }
}
function drawHackAttempt(r) {
  clearHackTimer();
  const isWeekly = r.mode === "weekly";
  const items = isWeekly ? r.questions : r.challenges;
  const answers = new Array(items.length).fill(null);
  const hintsUsed = new Set();
  let submitted = false;
  const deadline = new Date(r.deadlineAt).getTime();
  const clockOffset = new Date(r.serverNow).getTime() - Date.now();
  const title = isWeekly ? "⚡ Weekly Hackathon" : "💎 Pro Hackathon";
  const itemHtml = isWeekly
    ? items.map((q, qi) => `<div class="card" style="margin:12px 0"><span class="pill">${esc(q.subjectName)}</span> <span class="pill">${esc(q.source)}</span><br><b>Q${qi + 1}. ${esc(q.q)}</b>
      ${q.options.map((o, oi) => `<button class="option" data-q="${qi}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}</div>`).join("")
    : items.map((c, ci) => `<div class="card" style="margin:12px 0"><span class="pill">${esc(c.subjectName)}</span> <span class="pill">${c.points} points</span>
      <h3>${ci + 1}. ${esc(c.title)}</h3><p>${esc(c.task)}</p>
      ${c.kind === "mcq"
        ? c.options.map((o, oi) => `<button class="option" data-q="${ci}" data-o="${oi}">${"ABCD"[oi]}. ${esc(o)}</button>`).join("")
        : c.kind === "code" || c.kind === "sql"
          ? `<p><b>✍️ Write your program from scratch.</b> <span class="muted">Editor is blank on purpose — no starter code.</span></p><div class="terminal"><div class="term-head">${esc(ME.user.name.split(" ")[0].toLowerCase())}@btech-hackathon:~$ ${esc(c.id)}</div><textarea rows="8" spellcheck="false" data-answer="${ci}" aria-label="${esc(c.title)} answer" placeholder="${c.kind === "sql" ? "Write your SQL from scratch here..." : "Write your program from scratch here..."}">${esc(c.starter || "")}</textarea></div>`
          : `<input data-answer="${ci}" placeholder="${c.kind === "numeric" ? "Write only the number" : "Write your expression"}" autocomplete="off">`}
      <div>
        ${c.kind !== "mcq" ? `<button class="btn secondary" data-check="${ci}">▶ Check (${r.checkLimit} checks)</button>` : ""}
        <button class="btn secondary" data-hint="${ci}">💡 Hint (-${r.hintCost} points)</button>
      </div>
      <div id="hackFeed-${ci}"></div></div>`).join("");
  app.innerHTML = `<h1>${title}</h1>
  <div class="hack-head">
    <div class="hack-timer" id="hackClock">--:--</div>
    <div class="grow">
      <b>${r.scored ? "🏆 Scored attempt" : "📝 Practice try — not scored"}</b> · Week ${esc(r.weekKey)}<br>
      <span id="hackProgress">Answered 0/${items.length}</span>
      <div class="bar"><div id="hackBar" style="width:0%"></div></div>
      <span class="muted">Auto-submit when time finishes. Timer keeps running if you leave this page.</span>
    </div>
  </div>
  ${r.resumed ? `<div class="error">⏳ Resumed your attempt — timer was running while you were away.</div>` : ""}
  ${itemHtml}
  <button class="btn good" id="hackSubmit" style="width:100%">🏁 Submit ${isWeekly ? "Weekly" : "Pro"} Hackathon</button>
  <div id="hackSubmitMsg"></div>`;
  window.scrollTo(0, 0);
  const drawProgress = () => {
    const n = answers.filter((a, i) =>
      a !== null && a !== undefined && String(a).trim() !== "" && a !== items[i].starter).length;
    document.getElementById("hackProgress").textContent =
      `${isWeekly ? "Answered" : "Attempted"} ${n}/${items.length}`;
    document.getElementById("hackBar").style.width = Math.round(n / items.length * 100) + "%";
  };
  app.querySelectorAll(".option").forEach((b) => b.onclick = () => {
    if (submitted) return;
    const qi = +b.dataset.q;
    answers[qi] = +b.dataset.o;
    app.querySelectorAll(`.option[data-q="${qi}"]`).forEach((x) =>
      x.classList.toggle("selected", +x.dataset.o === answers[qi]));
    drawProgress();
  });
  app.querySelectorAll("[data-answer]").forEach((input) => {
    const ci = +input.dataset.answer;
    if (items[ci].starter) answers[ci] = items[ci].starter;
    input.oninput = () => { answers[ci] = input.value; drawProgress(); };
  });
  app.querySelectorAll("[data-check]").forEach((b) => b.onclick = async () => {
    const ci = +b.dataset.check, c = items[ci];
    const feed = document.getElementById("hackFeed-" + ci);
    b.disabled = true;
    try {
      const res = await post("/api/hackathon/pro/check",
        { attemptId: r.attemptId, challengeId: c.id, answer: answers[ci] ?? "" });
      feed.innerHTML = `<div class="${res.passed ? "success" : "error"}">
        ${res.passed ? "✅ Passed this challenge!" : "❌ Not yet — fix ❌ steps below."}
        <ul>${res.checks.map((x) => `<li>${x.ok ? "✅" : "❌"} ${esc(x.label)}</li>`).join("")}</ul>
        Your output: <code>${esc(res.output)}</code><br>
        <span class="muted">${esc(res.note)} Checks left: ${res.checksLeft}</span></div>`;
      b.textContent = `▶ Check (${res.checksLeft} checks left)`;
      if (res.checksLeft <= 0) return;
    } catch (e) { feed.innerHTML = `<div class="error">${esc(e.message)}</div>`; }
    b.disabled = false;
  });
  app.querySelectorAll("[data-hint]").forEach((b) => b.onclick = async () => {
    const ci = +b.dataset.hint, c = items[ci];
    const feed = document.getElementById("hackFeed-" + ci);
    if (!hintsUsed.has(c.id) && !confirm(`Hint costs ${r.hintCost} points from this challenge. Use hint?`)) return;
    try {
      const res = await post("/api/hackathon/pro/hint", { attemptId: r.attemptId, challengeId: c.id });
      hintsUsed.add(c.id);
      b.textContent = `💡 Hint used (-${r.hintCost} points)`;
      feed.innerHTML = `<div class="success">💡 <b>Hint:</b> ${esc(res.hint)}</div>` + feed.innerHTML;
    } catch (e) { feed.innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  });
  const submit = async (auto) => {
    if (submitted) return;
    const blank = items.length - answers.filter((a, i) =>
      a !== null && a !== undefined && String(a).trim() !== "" && a !== items[i].starter).length;
    if (!auto && blank > 0 && !confirm(`${blank} question(s) not answered. Submit anyway?`)) return;
    submitted = true;
    clearHackTimer();
    const btn = document.getElementById("hackSubmit");
    if (btn) { btn.disabled = true; btn.textContent = auto ? "⏰ Time up — auto-submitting..." : "Submitting..."; }
    try {
      const res = await post("/api/hackathon/submit",
        { attemptId: r.attemptId, answers: answers.map((a) => a === null ? (isWeekly ? null : "") : a) });
      ME = { ...ME, ...res }; renderDrawer();
      drawHackResults(res);
    } catch (e) {
      submitted = false;
      const msg = document.getElementById("hackSubmitMsg");
      if (msg) msg.innerHTML = `<div class="error">${esc(e.message)} Please tap Submit again.</div>`;
      if (btn) { btn.disabled = false; btn.textContent = "🏁 Submit again"; }
    }
  };
  document.getElementById("hackSubmit").onclick = () => submit(false);
  const tick = () => {
    const left = Math.round((deadline - (Date.now() + clockOffset)) / 1000);
    const clock = document.getElementById("hackClock");
    if (!clock) { clearHackTimer(); return; }
    clock.textContent = "⏱️ " + fmtClock(left);
    clock.classList.toggle("hack-timer-low", left <= 60);
    if (left <= 0) submit(true);
  };
  tick();
  hackTimer = setInterval(tick, 1000);
  drawProgress();
}
function drawHackResults(r) {
  clearHackTimer();
  const isWeekly = r.mode === "weekly";
  const breakdown = isWeekly
    ? `<p>Answer points: <b>${r.breakdown.answerPoints}</b> (${r.correct} correct x 40)<br>
       Speed bonus: <b>+${r.breakdown.speedBonus}</b>${r.timeUp ? " (time-up: no speed bonus)" : ""}</p>`
    : `<p>Challenge points: <b>${r.breakdown.challengePoints}</b><br>
       Hint cost: <b>-${r.breakdown.hintCostTotal}</b></p>`;
  const results = isWeekly
    ? r.results.map((x, i) => `<div class="card" style="margin:12px 0"><span class="pill">${esc(x.subjectName)}</span><br><b>Q${i + 1}. ${esc(x.q)}</b>
      ${x.options.map((o, oi) => `<button class="option ${x.answer === oi ? "correct" : x.choice === oi ? "wrong" : ""}" disabled>${"ABCD"[oi]}. ${esc(o)}</button>`).join("")}
      <p>${x.correct ? "✅ Correct" : "❌ Wrong"} — ${esc(x.explain)}</p></div>`).join("")
    : r.results.map((x, i) => `<div class="card" style="margin:12px 0"><span class="pill">${esc(x.subjectName)}</span> <span class="pill">${x.earned}/${x.points} points</span>
      <h3>${i + 1}. ${esc(x.title)} ${x.correct ? "✅" : "❌"}</h3>
      <p>Your answer: <code>${esc(String(x.yourAnswer).slice(0, 200))}</code><br>
      Expected answer: <b>${esc(x.expected)}</b>${x.hintUsed ? `<br><span class="muted">Hint used (-10 points if correct)</span>` : ""}</p>
      <p>${esc(x.explain)}</p></div>`).join("");
  app.innerHTML = `<h1>${isWeekly ? "⚡ Weekly" : "💎 Pro"} Hackathon Result</h1>
  <div class="card" style="text-align:center">
    <p style="font-size:44px;margin:6px 0"><b>${r.score}/1000</b></p>
    <p>${r.correct}/${r.total} correct · Time ${fmtClock(r.elapsedSec || 0)}${r.timeUp ? " · ⏰ Time-up submit" : ""}</p>
    ${r.practice ? `<p class="muted">📝 Practice try — score, XP and leaderboard not changed.</p>`
      : `<p>🏆 Scored attempt saved for week ${esc(r.weekKey)}.${r.xpAwarded ? ` <b>+${r.xpAwarded} XP</b>` : ""}</p>`}
    ${breakdown}
    <button class="btn good" id="hackBack">🏆 Back to Hackathons + Leaderboard</button>
  </div>
  <h2>Answers + explanations</h2>${results}`;
  window.scrollTo(0, 0);
  document.getElementById("hackBack").onclick = () => hackathonView();
}

function notFound() { app.innerHTML = `<div class="card"><h2>Page not found</h2><a class="btn" href="/">Go Home</a></div>`; }

function route() {
  if (location.hash.startsWith("#/")) {
    const clean = location.hash.slice(1) || "/";
    history.replaceState({}, "", clean);
  }
  const parts = location.pathname.replace(/^\//, "").split("/").filter(Boolean).map(decodeURIComponent);
  clearHackTimer();
  window.scrollTo(0, 0);
  if (!ME) {
    if (parts[0] === "register") return authView("register");
    if (parts[0] === "reset") return authView("reset");
    return authView("login");
  }
  if (ME.user.emailVerificationEnforced && !ME.user.emailVerified) return verifyEmailView();
  if (parts[0] === "" || parts[0] === "login" || parts[0] === "register") return homeView();
  if (parts[0] === "subject") return subjectView(parts[1]);
  if (parts[0] === "lesson") return lessonView(parts[1]);
  if (parts[0] === "plan") return planView();
  if (parts[0] === "quiz") return quizView(parts[1]);
  if (parts[0] === "flashcards") return flashcardsView(parts[1]);
  if (parts[0] === "daily") return dailyView();
  if (parts[0] === "hackathon") return hackathonView();
  if (parts[0] === "search") return searchView();
  if (parts[0] === "badges") return badgesView();
  if (parts[0] === "profile") return profileView();
  if (parts[0] === "videos") return videosView();
  if (parts[0] === "mock") return mockView();
  if (parts[0] === "pyq") return pyqView();
  if (parts[0] === "lab") return labDetailView(decodeURIComponent(parts[1]||""));
  if (parts[0] === "labs") return labsView(parts[1]);
  if (parts[0] === "coding" && parts[1]) return codingOneView(parts[1]);
  if (parts[0] === "coding") return codingView();
  if (parts[0] === "references") return referencesView();
  if (parts[0] === "formula") return formulaView();
  if (parts[0] === "admin") return adminView();
  return notFound();
}
async function loadMe() {
  try { ME = await api("/api/me"); } catch { ME = null; }
  renderDrawer();
}
async function loadContent() {
  // Full lessons/labs/notes data is login-only; logged-out pages use the
  // minimal public metadata (subject names/codes) only.
  if (!ME || (ME.user.emailVerificationEnforced && !ME.user.emailVerified)) { CONTENT = PUBLIC_META; return; }
  try { CONTENT = await api("/api/content"); } catch { CONTENT = PUBLIC_META; }
  renderDrawer();
}
window.addEventListener("popstate", route);
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
  const url = new URL(a.href, location.origin);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  e.preventDefault(); openDrawer(false); navigate(url.pathname);
});
(async () => {
  PUBLIC_META = await api("/api/public-meta");
  CONTENT = PUBLIC_META;
  await loadMe();
  await loadContent();
  route(); renderTutor();
})().catch((e) => { app.innerHTML = `<div class="error">Could not load. ${esc(e.message)}<br>Wait a minute (free server waking up) and refresh.</div>`; });
