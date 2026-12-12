// m.labs app simulations. Each sim draws its app inside a 360 x 780 phone screen.
// sim(screen, ctl): ctl.demo = true means it plays itself (portal preview); false = the visitor drives it.
(() => {
"use strict";
const W = 360, H = 780;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad = n => String(n).padStart(2, "0");
const clock = () => { const d = new Date(); return `${d.getHours()}:${pad(d.getMinutes())}`; };
const rnd = (a, b) => a + Math.random() * (b - a);

// controller: tracks timers so every sim stops cleanly
function makeCtl(screen, demo) {
  const tm = new Set(), rafs = new Set();
  let paused = false, alive = true;
  const ctl = {
    demo, screen,
    get paused() { return paused; },
    t(fn, ms) { const id = setTimeout(() => { tm.delete(id); if (alive) fn(); }, ms); tm.add(id); return id; },
    iv(fn, ms) { const id = setInterval(() => { if (alive && !paused) fn(); }, ms); tm.add(id); return id; },
    // frame loop at ~30 fps while visible
    loop(fn) {
      let last = performance.now(), acc = 0;
      const tick = now => {
        if (!alive) return;
        const dt = Math.min(.1, (now - last) / 1000); last = now; acc += dt;
        if (!paused && acc >= 1 / 32) { fn(acc, now / 1000); acc = 0; }
        const id = requestAnimationFrame(tick); rafs.clear(); rafs.add(id);
      };
      rafs.add(requestAnimationFrame(tick));
    },
    // a scripted demo: list of [waitMs, fn], repeats forever
    script(steps, gap = 1200) {
      let i = 0;
      const run = () => { if (!alive) return; const [ms, fn] = steps[i]; ctl.t(() => { if (!paused) fn(); i = (i + 1) % steps.length; run(); }, ms + (i === 0 ? gap : 0)); };
      run();
    },
    // show a finger tap on an element (demo only), then run fn
    tap(target, fn) {
      if (!target) return fn && fn();
      const r = target.getBoundingClientRect(), s = screen.getBoundingClientRect(), k = s.width / W || 1;
      const f = el("i", "sim-finger");
      f.style.left = ((r.left + r.width / 2 - s.left) / k) + "px"; f.style.top = ((r.top + r.height / 2 - s.top) / k) + "px";
      screen.append(f); ctl.t(() => f.remove(), 700);
      ctl.t(() => fn && fn(), 180);
    },
    pause(v) { paused = v; },
    stop() { alive = false; tm.forEach(id => { clearTimeout(id); clearInterval(id); }); rafs.forEach(cancelAnimationFrame); tm.clear(); },
    get alive() { return alive; }
  };
  return ctl;
}

// status bar + home bar shared by all phone sims
function chrome(screen, { dark = true, tint = "" } = {}) {
  const sb = el("div", "sim-status" + (dark ? "" : " light"));
  sb.innerHTML = `<b class="sim-time">${clock()}</b><span class="sim-icons"><i class="sig"></i><i class="wifi"></i><i class="bat"></i></span>`;
  if (tint) sb.style.color = tint;
  screen.append(sb);
  const hb = el("i", "sim-home" + (dark ? "" : " light")); screen.append(hb);
  return sb;
}
function canvas(screen, w = W, h = H) {
  const c = el("canvas", "sim-canvas"); const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = w * dpr; c.height = h * dpr; c.style.width = w + "px"; c.style.height = h + "px";
  const x = c.getContext("2d"); x.scale(dpr, dpr); screen.append(c); return [c, x];
}
// pointer position in screen units
function pos(screen, e) { const r = screen.getBoundingClientRect(), k = r.width / W || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }

const SIMS = {};

/* ---------- Terra: dotted Earth with real day and night ---------- */
SIMS.terra = (s, ctl) => {
  s.style.background = "#000";
  const [c, x] = canvas(s);
  const lock = el("div", "terra-lock", `<b>${clock()}</b><span>${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span>`);
  s.append(lock); chrome(s);
  // land: rough continents as blobs (lat, lon, radius in degrees)
  const blobs = [[48, -100, 24], [62, -120, 16], [35, -95, 14], [-12, -58, 17], [-32, -64, 10], [50, 12, 12], [60, 30, 12], [8, 20, 21], [-12, 26, 14], [27, 12, 13], [48, 85, 26], [60, 100, 22], [35, 105, 15], [21, 78, 9], [25, 45, 9], [-25, 134, 12], [72, -40, 8], [64, 160, 12], [-78, 0, 14], [-78, 120, 14], [-78, -120, 14], [0, 113, 7], [36, 138, 4]];
  const D = Math.PI / 180, pts = [];
  const N = 2600;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const lat = Math.asin(y) / D, lon = ((Math.atan2(Math.sin(th) * r, Math.cos(th) * r) / D) + 540) % 360 - 180;
    let land = false;
    for (const [bl, bo, br] of blobs) { const dl = lat - bl, dn = ((lon - bo + 540) % 360 - 180) * Math.cos(lat * D); if (dl * dl + dn * dn < br * br) { land = true; break; } }
    pts.push([lat * D, lon * D, land, Math.random()]);
  }
  let rot = 0, vel = .12, drag = null;
  const now = new Date(), sunLon = (-(now.getUTCHours() + now.getUTCMinutes() / 60 - 12) * 15) * D, sunLat = 23.4 * Math.sin((((now - new Date(now.getFullYear(), 0, 0)) / 864e5) - 81) / 365 * 2 * Math.PI) * D;
  const sun = [Math.cos(sunLat) * Math.cos(sunLon), Math.sin(sunLat), Math.cos(sunLat) * Math.sin(sunLon)];
  const R = 148, cx = W / 2, cy = 470, tilt = 18 * D;
  rot = -(sunLon + 35 * D) + Math.PI / 2;
  ctl.loop((dt) => {
    if (!drag) rot += vel * dt;
    x.clearRect(0, 0, W, H);
    const g = x.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.5); g.addColorStop(0, "rgba(70,140,255,.22)"); g.addColorStop(1, "rgba(70,140,255,0)");
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.5, 0, 7); x.fill();
    x.fillStyle = "#050b16"; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    for (const [la, lo, land, j] of pts) {
      const X0 = Math.cos(la) * Math.cos(lo), Y0 = Math.sin(la), Z0 = Math.cos(la) * Math.sin(lo);
      const day = X0 * sun[0] + Y0 * sun[1] + Z0 * sun[2];
      const a = lo + rot, px = Math.cos(la) * Math.sin(a), pz = Math.cos(la) * Math.cos(a);
      const py = Y0 * Math.cos(tilt) - pz * Math.sin(tilt), pzz = Y0 * Math.sin(tilt) + pz * Math.cos(tilt);
      if (pzz < 0) continue;
      const sx = cx + px * R, sy = cy - py * R, sz = 1.3 + pzz * 1.9;
      if (land) {
        if (day > -.05) x.fillStyle = `hsl(${88 + j * 45},${45 + day * 20}%,${38 + day * 30}%)`;
        else x.fillStyle = j > .55 ? `rgba(255,205,120,${.5 + j * .5})` : "rgba(60,70,90,.55)";
        x.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
      } else { x.fillStyle = day > 0 ? `rgba(70,150,240,${.35 + day * .55})` : "rgba(40,70,120,.28)"; x.fillRect(sx - .8, sy - .8, 1.6, 1.6); }
    }
    const lim = x.createRadialGradient(cx - R * .3, cy - R * .3, R * .2, cx, cy, R); lim.addColorStop(0, "rgba(255,255,255,.06)"); lim.addColorStop(1, "rgba(0,0,0,.35)");
    x.fillStyle = lim; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  });
  if (!ctl.demo) {
    c.style.touchAction = "none"; c.style.cursor = "grab";
    c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); drag = pos(s, e)[0]; vel = 0; });
    c.addEventListener("pointermove", e => { if (drag == null) return; const nx = pos(s, e)[0]; vel = (nx - drag) * .9; rot += (nx - drag) / R; drag = nx; });
    c.addEventListener("pointerup", () => { drag = null; vel = Math.max(-2, Math.min(2, vel)) || .12; });
  }
};

/* ---------- m.: minimalist icon home screen ---------- */
const GLYPHS = {
  Phone: '<path d="M6 3h3l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
  Messages: '<path d="M4 5h16v11H9l-5 4z"/>',
  Camera: '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 7l2-3h4l2 3"/>',
  Mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  Maps: '<path d="M9 4l6 2 5-2v14l-5 2-6-2-5 2V6z"/><path d="M9 4v14M15 6v14"/>',
  Music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  Photos: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
  Clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  Notes: '<path d="M5 3h10l4 4v14H5z"/><path d="M8 11h8M8 15h6"/>',
  Weather: '<circle cx="9" cy="10" r="4"/><path d="M7 19h10a4 4 0 0 0 0-8"/>',
  Wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5v4h-5z"/>',
  Settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  Browser: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  Calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  Telegram: '<path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/>',
  Banking: '<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>'
};
const svg = (n, sw = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[n] || ""}</svg>`;
SIMS["m-dot"] = (s, ctl) => {
  s.style.background = "#000"; s.style.color = "#f4f4f1";
  chrome(s);
  const home = el("div", "md-home");
  home.innerHTML = `<div class="md-clock"><b>${clock()}</b><span>${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span></div>`;
  const grid = el("div", "md-grid"), names = ["Telegram", "Mail", "Maps", "Music", "Photos", "Notes", "Weather", "Wallet", "Calendar", "Banking", "Clock", "Settings"];
  for (const n of names) { const b = el("button", "md-app", `<span>${svg(n)}</span><small>${n}</small>`); b.dataset.n = n; grid.append(b); }
  const dock = el("div", "md-dock"); for (const n of ["Phone", "Messages", "Browser", "Camera"]) { const b = el("button", "md-app", `<span>${svg(n)}</span>`); b.dataset.n = n; dock.append(b); }
  home.append(grid, dock); s.append(home);
  const open = el("div", "md-open"); s.append(open);
  const launch = b => {
    open.innerHTML = `<span>${svg(b.dataset.n, 1.2)}</span><b>${b.dataset.n}</b>`;
    open.className = "md-open on"; ctl.t(() => { open.className = "md-open"; }, ctl.demo ? 1300 : 1600);
  };
  s.querySelectorAll(".md-app").forEach(b => b.addEventListener("click", () => launch(b)));
  if (ctl.demo) ctl.script([[900, () => ctl.tap(grid.children[0], () => launch(grid.children[0]))], [2200, () => ctl.tap(dock.children[3], () => launch(dock.children[3]))], [2200, () => ctl.tap(grid.children[6], () => launch(grid.children[6]))]], 600);
};

/* ---------- m-: text only home screen ---------- */
SIMS["m-dash"] = (s, ctl) => {
  s.style.background = "#000"; s.style.color = "#e8e8e2";
  chrome(s);
  const apps = ["bank", "calendar", "camera", "chrome", "clock", "gmail", "maps", "messages", "music", "notes", "phone", "photos", "settings", "spotify", "telegram", "weather", "whatsapp", "youtube"];
  const w = el("div", "mx");
  w.innerHTML = `<p class="mx-time">${clock()}</p><p class="mx-meta">${new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}  ·  83%</p><ul class="mx-list"></ul><label class="mx-in"><span>&gt;</span><input type="text" autocomplete="off" spellcheck="false" aria-label="Type an app name"><i class="mx-caret"></i></label>`;
  s.append(w);
  const ul = w.querySelector("ul"), inp = w.querySelector("input");
  const draw = q => {
    ul.innerHTML = ""; const hits = apps.filter(a => a.includes(q)); (q ? hits : apps.slice(0, 11)).forEach((a, i) => { const li = el("li", i === 0 && q ? "hit" : "", a); li.addEventListener("click", () => fire(a)); ul.append(li); });
  };
  const fire = a => { w.classList.add("flash"); ul.innerHTML = `<li class="hit">opening ${a}…</li>`; ctl.t(() => { w.classList.remove("flash"); inp.value = ""; draw(""); }, 1100); };
  draw("");
  inp.addEventListener("input", () => draw(inp.value.toLowerCase().trim()));
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { const h = apps.find(a => a.includes(inp.value.toLowerCase().trim())); if (h) fire(h); } });
  if (ctl.demo) {
    inp.tabIndex = -1;
    const type = (word, then) => { let i = 0; const step = () => { inp.value = word.slice(0, ++i); draw(inp.value); if (i < word.length) ctl.t(step, 170); else ctl.t(then, 600); }; step(); };
    ctl.script([[800, () => type("tele", () => fire("telegram"))], [2600, () => type("spo", () => fire("spotify"))], [2600, () => type("ma", () => fire("maps"))]], 400);
  } else ctl.t(() => inp.focus({ preventScroll: true }), 300);
};

/* ---------- Enkirai: live coach in your ear ---------- */
SIMS.enkirai = (s, ctl) => {
  s.style.background = "linear-gradient(#0b0d12,#12100c)"; s.style.color = "#f1ece2";
  chrome(s);
  const w = el("div", "ek");
  w.innerHTML = `<header><span class="ek-live"><i></i>Listening</span><span class="ek-time">00:00</span></header>
  <div class="ek-feed"></div>
  <div class="ek-tip"><small>Tip in your ear</small><b></b></div>
  <footer><canvas class="ek-wave" width="600" height="110"></canvas><button class="ek-btn">Tip now</button></footer>`;
  s.append(w);
  const feed = w.querySelector(".ek-feed"), tip = w.querySelector(".ek-tip"), tipB = tip.querySelector("b"), tEl = w.querySelector(".ek-time");
  const lines = [["Them", "So what budget were you thinking for this?"], ["You", "We planned around twelve thousand for the first phase."], ["Them", "That's below what we usually see for this scope."], ["You", "What would the first phase include at that price?"], ["Them", "Design and the core flows. Integrations come later."], ["You", "Could we split the integrations into a second invoice?"]];
  const tips = ["Ask what's included before you defend the number.", "Pause. Let them name a figure first.", "Anchor on outcomes, not hours.", "Summarise the agreement out loud.", "They said 'usually'. Ask for an example."];
  let li = 0, ti = 0, sec = 0;
  const say = () => {
    const [who, t] = lines[li++ % lines.length]; const p = el("p", who === "You" ? "me" : "", `<small>${who}</small>${t}`);
    feed.append(p); while (feed.children.length > 4) feed.firstChild.remove();
  };
  const giveTip = () => { tipB.textContent = tips[ti++ % tips.length]; tip.classList.remove("on"); void tip.offsetWidth; tip.classList.add("on"); };
  ctl.iv(() => { sec++; tEl.textContent = `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }, 1000);
  ctl.iv(say, 2300); say(); ctl.t(say, 800);
  ctl.iv(giveTip, 5200); ctl.t(giveTip, 2600);
  w.querySelector(".ek-btn").addEventListener("click", giveTip);
  const cv = w.querySelector(".ek-wave"), x = cv.getContext("2d");
  ctl.loop((dt, t) => {
    x.clearRect(0, 0, 600, 110); x.fillStyle = "#e6b04f";
    for (let i = 0; i < 60; i++) { const a = Math.abs(Math.sin(t * 3 + i * .5) * Math.sin(t * 1.3 + i * .17)) * 46 + 4; x.globalAlpha = .35 + (i / 60) * .65; x.fillRect(i * 10, 55 - a, 5, a * 2); }
    x.globalAlpha = 1;
  });
  if (ctl.demo) ctl.script([[4000, () => ctl.tap(w.querySelector(".ek-btn"), giveTip)]]);
};

/* ---------- Tremo: shake for light ---------- */
SIMS.tremo = (s, ctl) => {
  s.style.background = "#07070a"; s.style.color = "#f4efe2";
  chrome(s);
  const w = el("div", "tr");
  w.innerHTML = `<div class="tr-beam"></div><p class="tr-state">Torch off</p><button class="tr-btn" aria-label="Torch"><span></span></button><p class="tr-hint">Shake twice to switch on</p>
  <div class="tr-rows"><div><span>Shake strength</span><b>Medium</b></div><div><span>Flip to sleep</span><i class="tr-sw on"></i></div><div><span>Brightness</span><i class="tr-bar"><i></i></i></div></div>`;
  s.append(w);
  let on = false;
  const set = v => { on = v; w.classList.toggle("on", on); w.querySelector(".tr-state").textContent = on ? "Torch on" : "Torch off"; };
  const shake = () => { s.classList.remove("tr-shake"); void s.offsetWidth; s.classList.add("tr-shake"); ctl.t(() => set(!on), 520); };
  w.querySelector(".tr-btn").addEventListener("click", () => set(!on));
  w.querySelector(".tr-sw").addEventListener("click", e => e.currentTarget.classList.toggle("on"));
  if (ctl.demo) ctl.script([[1000, shake], [2600, shake]], 300);
  else {
    w.querySelector(".tr-hint").textContent = "Shake your mouse or finger fast, or tap the button";
    let lx = null, lt = 0, hits = 0;
    s.addEventListener("pointermove", e => { const [px] = pos(s, e), now = performance.now(); if (lx != null) { const v = Math.abs(px - lx) / Math.max(1, now - lt); if (v > 2.2) { hits++; if (hits > 6) { hits = 0; shake(); } } } lx = px; lt = now; });
    // on a real phone: shake the phone itself
    let lastShake = 0;
    const dm = e => { const a = e.accelerationIncludingGravity || e.acceleration; if (!a || !ctl.alive) return; const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0), n = performance.now(); if (g > 24 && n - lastShake > 900) { lastShake = n; shake(); } };
    addEventListener("devicemotion", dm); const prev = ctl.onStop; ctl.onStop = () => { removeEventListener("devicemotion", dm); prev && prev(); };
  }
};

/* ---------- Vocra: teleprompter that follows your voice ---------- */
SIMS.vocra = (s, ctl) => {
  s.style.background = "#000"; s.style.color = "#fff";
  chrome(s);
  const script = "Good evening and thank you for coming. Tonight I want to talk about one simple idea. Small tools, built with care, change how a day feels. You pick up your phone, it does one thing, and it gets out of the way. That is what we build. No ads. No accounts. Pay once and it is yours.";
  const w = el("div", "vc");
  w.innerHTML = `<div class="vc-mask"><p class="vc-text"></p></div><i class="vc-line"></i><footer><span class="vc-mic"><i></i></span><b class="vc-st">Waiting for your voice</b><button class="vc-hold">Hold to speak</button></footer>`;
  s.append(w);
  const p = w.querySelector(".vc-text"), words = script.split(" ");
  p.innerHTML = words.map(t => `<span>${t}</span>`).join(" ");
  const spans = [...p.children]; let idx = 0, talking = false, acc = 0;
  const st = w.querySelector(".vc-st");
  const say = v => { talking = v; w.classList.toggle("talk", v); st.textContent = v ? "Following your voice" : "Paused, waiting for you"; };
  ctl.loop(dt => {
    if (!talking) return; acc += dt;
    if (acc > .32) { acc = 0; spans[idx]?.classList.add("said"); idx++; if (idx >= spans.length) { idx = 0; spans.forEach(sp => sp.classList.remove("said")); } }
    const cur = spans[idx]; if (cur) p.style.transform = `translateY(${-(cur.offsetTop - 230)}px)`;
  });
  const hold = w.querySelector(".vc-hold");
  if (ctl.demo) ctl.script([[600, () => say(true)], [3800, () => say(false)], [1400, () => say(true)], [3000, () => say(false)]], 200);
  else { hold.addEventListener("pointerdown", () => say(true)); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => hold.addEventListener(ev, () => say(false))); }
};

/* ---------- Zenataro: lock the whole phone ---------- */
SIMS.zenataro = (s, ctl) => {
  s.style.background = "#050807"; s.style.color = "#eaf3ee";
  chrome(s);
  const w = el("div", "zn");
  w.innerHTML = `<p class="zn-k">Focus for</p><div class="zn-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="bg"/><circle cx="100" cy="100" r="88" class="fg"/></svg><b>25:00</b><small>minutes</small></div>
  <div class="zn-steps"><button data-d="-5">−5</button><button data-d="5">+5</button></div>
  <div class="zn-mode"><span>Hard mode</span><i class="zn-sw on"></i><small>No way out until the timer ends. Calls still ring.</small></div>
  <button class="zn-go">Hold to lock</button>
  <div class="zn-lock"><p>Locked</p><b>24:59</b><small>Breathe. Your apps will be here.</small><span class="zn-only">Phone · Alarm</span></div>`;
  s.append(w);
  let mins = 25, left = 0, timer = 0;
  const ring = w.querySelector(".fg"), num = w.querySelector(".zn-ring b"), L = 2 * Math.PI * 88;
  ring.style.strokeDasharray = L;
  const draw = () => { num.textContent = `${mins}:00`; ring.style.strokeDashoffset = L * (1 - mins / 120); };
  draw();
  w.querySelectorAll(".zn-steps button").forEach(b => b.addEventListener("click", () => { mins = Math.max(5, Math.min(120, mins + +b.dataset.d)); draw(); }));
  w.querySelector(".zn-sw").addEventListener("click", e => e.currentTarget.classList.toggle("on"));
  const lockB = w.querySelector(".zn-lock b");
  const lock = () => {
    left = mins * 60; w.classList.add("locked");
    clearInterval(timer); timer = ctl.iv(() => { left = Math.max(0, left - 37); lockB.textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`; if (!left) unlock(); }, 100);
  };
  const unlock = () => { clearInterval(timer); w.classList.remove("locked"); };
  const go = w.querySelector(".zn-go");
  if (ctl.demo) ctl.script([[900, () => ctl.tap(w.querySelector("[data-d='5']"), () => { mins += 5; draw(); })], [900, () => ctl.tap(go, lock)], [3800, unlock], [600, () => { mins = 25; draw(); }]], 400);
  else {
    let hold = 0; go.addEventListener("pointerdown", () => { go.classList.add("holding"); hold = setTimeout(lock, 900); });
    ["pointerup", "pointerleave"].forEach(ev => go.addEventListener(ev, () => { go.classList.remove("holding"); clearTimeout(hold); }));
    w.querySelector(".zn-lock").addEventListener("dblclick", unlock);
    w.querySelector(".zn-lock small").textContent = "Demo: double tap to end early. The real app has no way out.";
  }
};

/* ---------- Kvitra / Billeva: invoice makers ---------- */
function invoiceSim(s, ctl, o) {
  s.style.background = o.bg; s.style.color = "#f3f5f7";
  chrome(s);
  const w = el("div", "iv");
  w.innerHTML = `<header><b>${o.title}</b><span class="iv-lang">${o.langs ? o.langs[0] : ""}</span></header>
  <div class="iv-paper"><div class="iv-top"><div><small>${o.L.no}</small><b>${o.series}</b></div><div class="r"><small>${o.L.date}</small><b>${new Date().toLocaleDateString(o.locale)}</b></div></div>
  <div class="iv-who"><small>${o.L.to}</small><b>${o.client}</b><span>${o.clientId}</span></div>
  <table><tbody></tbody></table>
  <div class="iv-sum"><div><span>${o.L.net}</span><b class="n"></b></div><div><span class="vl">${o.L.vat}</span><b class="v"></b></div><div class="tot"><span>${o.L.total}</span><b class="t"></b></div></div>
  <p class="iv-note">${o.note || ""}</p></div>
  <div class="iv-bar"><button class="iv-add">${o.L.add}</button><button class="iv-pdf">PDF</button></div>
  <div class="iv-sent"><b>✓</b><span>${o.L.sent}</span></div>`;
  s.append(w);
  const tb = w.querySelector("tbody"); let rows = [];
  const fmt = v => v.toLocaleString(o.locale, { style: "currency", currency: o.cur });
  const draw = () => {
    tb.innerHTML = rows.map(r => `<tr><td>${r[0]}<small>${r[1]} × ${fmt(r[2])}</small></td><td>${fmt(r[1] * r[2])}</td></tr>`).join("");
    const n = rows.reduce((a, r) => a + r[1] * r[2], 0), v = n * o.rate;
    w.querySelector(".n").textContent = fmt(n); w.querySelector(".v").textContent = fmt(v); w.querySelector(".t").textContent = fmt(n + v);
  };
  let k = 0;
  const add = () => { if (rows.length >= 4) rows = []; rows.push(o.items[k++ % o.items.length]); draw(); const r = tb.lastElementChild; r && r.classList.add("new"); };
  const send = () => { w.classList.add("sent"); ctl.t(() => w.classList.remove("sent"), 1300); };
  add(); add();
  w.querySelector(".iv-add").addEventListener("click", add);
  w.querySelector(".iv-pdf").addEventListener("click", send);
  if (o.langs) {
    let li = 0; const chip = w.querySelector(".iv-lang");
    const swap = () => { li = (li + 1) % o.langs.length; chip.textContent = o.langs[li]; const L = o.byLang[o.langs[li]]; w.querySelector(".iv-top small").textContent = L[0]; w.querySelector(".iv-who small").textContent = L[1]; w.querySelector(".tot span").textContent = L[2]; };
    chip.addEventListener("click", swap); o.swap = () => ctl.tap(chip, swap);
  }
  if (ctl.demo) ctl.script([[900, () => ctl.tap(w.querySelector(".iv-add"), add)], [1200, () => ctl.tap(w.querySelector(".iv-add"), add)], ...(o.swap ? [[1100, o.swap]] : []), [1300, () => ctl.tap(w.querySelector(".iv-pdf"), send)], [1500, () => { rows = []; add(); }]], 300);
}
SIMS.kvitra = (s, ctl) => invoiceSim(s, ctl, {
  bg: "#06121a", title: "Sąskaita faktūra", series: "KV-0042", locale: "lt-LT", cur: "EUR", rate: .21,
  client: "UAB Šiaurės langai", clientId: "Įm. k. 304512398 · PVM LT100011223",
  L: { no: "Serija ir Nr.", date: "Data", to: "Pirkėjas", net: "Suma be PVM", vat: "PVM 21 %", total: "Mokėti", add: "+ Eilutė", sent: "Išsiųsta pirkėjui" },
  items: [["Lango montavimas", 2, 85], ["Palangės", 3, 24.5], ["Sandarinimas", 1, 40], ["Atvykimas", 1, 15]]
});
SIMS.billeva = (s, ctl) => invoiceSim(s, ctl, {
  bg: "#061514", title: "Invoice", series: "INV-2026-118", locale: "en-IE", cur: "EUR", rate: 0,
  client: "Nordlicht Studio GmbH", clientId: "VAT DE298765431 · checked in VIES ✓",
  note: "Reverse charge: VAT to be accounted for by the recipient (Art. 196, Directive 2006/112/EC).",
  langs: ["EN", "DE", "LT", "FR"], byLang: { EN: ["Invoice no.", "Bill to", "Total due"], DE: ["Rechnungsnr.", "Rechnung an", "Gesamtbetrag"], LT: ["Sąskaitos Nr.", "Pirkėjas", "Mokėti"], FR: ["Facture n°", "Facturé à", "Total dû"] },
  L: { no: "Invoice no.", date: "Date", to: "Bill to", net: "Net", vat: "VAT 0 % reverse charge", total: "Total due", add: "+ Line", sent: "Sent with a SEPA QR" },
  items: [["Brand identity", 1, 1800], ["Website design", 1, 2400], ["Extra revisions", 3, 120], ["Copy edits", 4, 60]]
});

/* ---------- Qodra: QR codes ---------- */
function qrMatrix(text, n = 29) {
  let h = 2166136261; const bits = [];
  for (let i = 0; i < n * n; i++) { h ^= text.charCodeAt(i % Math.max(1, text.length)) + i; h = Math.imul(h, 16777619); bits.push((h >>> 13) & 1); }
  const m = [], fin = (r, c, x, y) => { const dx = x - c, dy = y - r; if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return -1; return (dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5)) ? 1 : 0; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = -1; for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) { const f = fin(r, c, x, y); if (f >= 0) v = f; }
    if (v < 0 && ((x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8))) v = 0;
    if (v < 0 && (x === 6 || y === 6)) v = (x + y) % 2 ? 0 : 1;
    m.push(v < 0 ? bits[y * n + x] : v);
  }
  return m;
}
SIMS.qodra = (s, ctl) => {
  s.style.background = "#041012"; s.style.color = "#e9fbfb";
  chrome(s);
  const w = el("div", "qd");
  w.innerHTML = `<header><b>New code</b></header><div class="qd-kinds"><button class="on" data-k="Link">Link</button><button data-k="Wi-Fi">Wi-Fi</button><button data-k="Contact">Contact</button><button data-k="Text">Text</button></div>
  <label class="qd-in"><small>Link</small><input type="text" autocomplete="off" spellcheck="false" value="https://mlabs.lt"></label>
  <div class="qd-card"><canvas width="290" height="290"></canvas><span>Never expires · no tracking</span></div>
  <div class="qd-bar"><button>Save</button><button>Share</button><button>Print</button></div>`;
  s.append(w);
  const cv = w.querySelector("canvas"), x = cv.getContext("2d"), inp = w.querySelector("input"), lab = w.querySelector(".qd-in small");
  const draw = () => {
    const m = qrMatrix(inp.value || " "), n = 29, z = 290 / (n + 4);
    x.fillStyle = "#fff"; x.fillRect(0, 0, 290, 290); x.fillStyle = "#03161a";
    m.forEach((v, i) => { if (v) { const px = (i % n + 2) * z, py = (Math.floor(i / n) + 2) * z; x.beginPath(); x.roundRect ? x.roundRect(px + .4, py + .4, z - .8, z - .8, z * .28) : x.rect(px, py, z, z); x.fill(); } });
  };
  draw(); inp.addEventListener("input", draw);
  const samples = { Link: "https://mlabs.lt", "Wi-Fi": "WIFI:S:Home-5G;T:WPA;P:kodas2026;;", Contact: "BEGIN:VCARD\nFN:Marius\nTEL:+370…", Text: "Table 4 · menu inside" };
  const pick = b => { w.querySelectorAll(".qd-kinds button").forEach(o => o.classList.toggle("on", o === b)); lab.textContent = b.dataset.k; inp.value = samples[b.dataset.k]; draw(); };
  w.querySelectorAll(".qd-kinds button").forEach(b => b.addEventListener("click", () => pick(b)));
  if (ctl.demo) { inp.tabIndex = -1; const ks = [...w.querySelectorAll(".qd-kinds button")]; let i = 0; ctl.script([[1600, () => { i = (i + 1) % ks.length; ctl.tap(ks[i], () => pick(ks[i])); }]]); }
};

/* ---------- Tonaro: metronome and tuner ---------- */
SIMS.tonaro = (s, ctl) => {
  s.style.background = "#0c0610"; s.style.color = "#fbeef7";
  chrome(s);
  const w = el("div", "tn");
  w.innerHTML = `<div class="tn-tabs"><button class="on" data-t="m">Metronome</button><button data-t="t">Tuner</button></div>
  <div class="tn-m"><div class="tn-dots"><i></i><i></i><i></i><i></i></div><b class="tn-bpm">96</b><small>BPM · 4/4</small><div class="tn-arm"><i></i></div><div class="tn-ctl"><button data-d="-1">−</button><button class="tn-tap">Tap</button><button data-d="1">+</button></div><button class="tn-play">Start</button></div>
  <div class="tn-t"><div class="tn-dial"><i class="tn-needle"></i></div><b class="tn-note">A</b><small class="tn-hz">440.0 Hz</small><p class="tn-in">In tune</p></div>`;
  s.append(w);
  let bpm = 96, playing = ctl.demo, beatN = 0, next = 0, ac = null, taps = [];
  const bpmEl = w.querySelector(".tn-bpm"), dots = [...w.querySelectorAll(".tn-dots i")], arm = w.querySelector(".tn-arm i"), play = w.querySelector(".tn-play");
  const setB = v => { bpm = Math.max(30, Math.min(240, Math.round(v))); bpmEl.textContent = bpm; };
  const click = acc => { if (ctl.demo || !ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = acc ? 1500 : 1000; g.gain.setValueAtTime(.25, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .05); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .06); };
  ctl.loop((dt, t) => {
    const per = 60 / bpm;
    if (playing) {
      if (t >= next) { next = t + per; const b = beatN++ % 4; dots.forEach((d, i) => d.classList.toggle("on", i === b)); click(b === 0); }
      const ph = 1 - (next - t) / per; arm.style.transform = `rotate(${Math.sin(ph * Math.PI) * 26 * (beatN % 2 ? 1 : -1)}deg)`;
    }
    if (w.classList.contains("tuner")) {
      const c = Math.sin(t * .9) * 18 * Math.max(0, Math.sin(t * .4)); w.querySelector(".tn-needle").style.transform = `rotate(${c}deg)`;
      w.querySelector(".tn-hz").textContent = (440 * Math.pow(2, c / 1200)).toFixed(1) + " Hz";
      w.querySelector(".tn-in").textContent = Math.abs(c) < 3 ? "In tune" : c > 0 ? "A little sharp" : "A little flat";
      w.querySelector(".tn-in").classList.toggle("ok", Math.abs(c) < 3);
    }
  });
  const setPlay = v => { playing = v; play.textContent = v ? "Stop" : "Start"; play.classList.toggle("on", v); if (v && !ac && !ctl.demo) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } };
  setPlay(playing);
  play.addEventListener("click", () => setPlay(!playing));
  w.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => setB(bpm + +b.dataset.d)));
  w.querySelector(".tn-tap").addEventListener("click", () => { const n = performance.now(); taps = taps.filter(t => n - t < 2500); taps.push(n); if (taps.length > 1) setB(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1))); });
  const tab = k => { w.classList.toggle("tuner", k === "t"); w.querySelectorAll(".tn-tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === k)); };
  w.querySelectorAll(".tn-tabs button").forEach(b => b.addEventListener("click", () => tab(b.dataset.t)));
  ctl.onStop = () => { try { ac && ac.close(); } catch (e) {} };
  if (ctl.demo) ctl.script([[2600, () => ctl.tap(w.querySelector("[data-d='1']"), () => setB(bpm + 24))], [2200, () => ctl.tap(w.querySelectorAll(".tn-tabs button")[1], () => tab("t"))], [3200, () => ctl.tap(w.querySelectorAll(".tn-tabs button")[0], () => { tab("m"); setB(96); })]], 200);
};

/* ---------- Siderel: star map ---------- */
SIMS.siderel = (s, ctl) => {
  s.style.background = "#02030a";
  const [c, x] = canvas(s);
  chrome(s);
  const card = el("div", "sd-card", `<div><small>Tonight</small><b>Good for stars</b><span>Clear from 22:00 · Moon sets 23:40</span></div><i>8<small>/10</small></i>`);
  const bar = el("div", "sd-bar", `<span>Point your phone at the sky</span><button class="sd-ar">AR</button>`);
  s.append(card, bar);
  const D = Math.PI / 180, stars = [];
  for (let i = 0; i < 1500; i++) stars.push([rnd(0, 360), rnd(-60, 85), Math.pow(Math.random(), 3) * 2.4 + .3, rnd(.4, 1), rnd(180, 240)]);
  const cons = [
    { n: "Orion", s: [[84, 7], [81, 6], [86, -1], [84, -1.2], [83, -.3], [79, -8], [88, -9.6]], l: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 6], [4, 5]] },
    { n: "Ursa Major", s: [[166, 56], [165, 61], [178, 53], [183, 57], [193, 55], [200, 54.9], [206, 49]], l: [[0, 1], [0, 2], [2, 3], [3, 1], [3, 4], [4, 5], [5, 6]] },
    { n: "Cassiopeia", s: [[2, 59], [10, 56.5], [14, 60.7], [21, 60.2], [28, 63.7]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { n: "Cygnus", s: [[310, 45], [305, 40], [296, 45], [311, 34], [292, 28]], l: [[0, 1], [1, 2], [1, 3], [1, 4]] }
  ];
  const planets = [["Jupiter", 96, 22, "#f3d6a0"], ["Saturn", 352, -6, "#e9d79c"], ["Moon", 130, 15, "#fff"]];
  let az = 86, alt = 10, dragP = null;
  const proj = (ra, de) => {
    let dx = ((ra - az + 540) % 360) - 180; const dy = de - alt;
    if (Math.abs(dx) > 30 || Math.abs(dy) > 62) return null;
    return [W / 2 - dx * 6.5, H / 2 - dy * 6.5];
  };
  ctl.loop((dt, t) => {
    if (ctl.demo) az = (az + dt * 3) % 360;
    x.fillStyle = "#02030a"; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, "rgba(40,30,90,0)"); g.addColorStop(1, "rgba(60,40,120,.35)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const [ra, de, m, tw, hu] of stars) { const p = proj(ra, de); if (!p) continue; const a = tw * (.7 + .3 * Math.sin(t * 2 + ra)); x.fillStyle = `hsla(${hu},60%,88%,${a})`; x.beginPath(); x.arc(p[0], p[1], m * .7, 0, 7); x.fill(); }
    x.font = "600 12px 'Bricolage Grotesque',system-ui"; x.textAlign = "center";
    for (const k of cons) {
      const ps = k.s.map(([ra, de]) => proj(ra, de)); if (ps.filter(Boolean).length < 3) continue;
      x.strokeStyle = "rgba(150,170,255,.45)"; x.lineWidth = 1;
      for (const [a, b] of k.l) if (ps[a] && ps[b]) { x.beginPath(); x.moveTo(...ps[a]); x.lineTo(...ps[b]); x.stroke(); }
      x.fillStyle = "#fff"; ps.forEach(p => { if (p) { x.beginPath(); x.arc(p[0], p[1], 2.4, 0, 7); x.fill(); } });
      const vis = ps.filter(Boolean), mx = vis.reduce((a, p) => a + p[0], 0) / vis.length, my = Math.max(...vis.map(p => p[1])) + 22;
      x.fillStyle = "rgba(190,200,255,.85)"; x.fillText(k.n, mx, my);
    }
    for (const [n, ra, de, cc] of planets) { const p = proj(ra, de); if (!p) continue; x.fillStyle = cc; x.shadowColor = cc; x.shadowBlur = 14; x.beginPath(); x.arc(p[0], p[1], n === "Moon" ? 11 : 4, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = "rgba(255,240,210,.9)"; x.fillText(n, p[0], p[1] - 14); }
    x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 1.2; x.beginPath(); x.arc(W / 2, H / 2, 16, 0, 7); x.stroke();
  });
  if (!ctl.demo) {
    c.style.touchAction = "none"; c.style.cursor = "grab";
    c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); dragP = pos(s, e); });
    c.addEventListener("pointermove", e => { if (!dragP) return; const p = pos(s, e); az = (az + (p[0] - dragP[0]) / 6.5 + 360) % 360; alt = Math.max(-20, Math.min(80, alt + (p[1] - dragP[1]) / 6.5)); dragP = p; });
    c.addEventListener("pointerup", () => dragP = null);
  }
};

/* ---------- Aerivo: can I fly today ---------- */
SIMS.aerivo = (s, ctl) => {
  s.style.background = "linear-gradient(#0a1230,#060a18 60%)"; s.style.color = "#eef2ff";
  chrome(s);
  const w = el("div", "ae");
  w.innerHTML = `<header><b>Kaunas</b><span>Today</span></header>
  <div class="ae-answer"><small>Can I fly?</small><b>Yes, 14:00 to 17:00</b><span>Best window today · steady wind</span></div>
  <div class="ae-h"><button data-m="10">10 m</button><button data-m="50">50 m</button><button class="on" data-m="120">120 m</button></div>
  <div class="ae-stats"><div><small>Wind</small><b class="w">6</b><span>m/s</span></div><div><small>Gusts</small><b class="g">9</b><span>m/s</span></div><div><small>Rain</small><b>0</b><span>%</span></div><div><small>Kp</small><b>2</b><span>GPS ok</span></div></div>
  <div class="ae-chart"></div><p class="ae-sel">14:00 · good to fly</p>`;
  s.append(w);
  const chart = w.querySelector(".ae-chart"), hrs = [];
  [3, 3.5, 4, 5, 6.5, 8, 9.5, 8.5, 6, 5, 4.5, 5, 6.5, 8.5, 10.5, 12, 11].forEach(v => hrs.push(v));
  let mult = 1;
  const draw = sel => {
    chart.innerHTML = ""; hrs.forEach((v, i) => { const sp = v * mult, b = el("button", "", `<i style="height:${Math.min(100, sp * 7)}%"></i><small>${i % 4 === 0 ? 6 + i : ""}</small>`); b.className = sp < 7 ? "ok" : sp < 10 ? "mid" : "bad"; if (i === sel) b.classList.add("sel"); b.addEventListener("click", () => pickH(i)); chart.append(b); });
  };
  let sel = 8;
  const pickH = i => { sel = i; const sp = hrs[i] * mult; w.querySelector(".ae-sel").textContent = `${6 + i}:00 · ${sp < 7 ? "good to fly" : sp < 10 ? "careful, gusty" : "stay grounded"}`; w.querySelector(".w").textContent = sp.toFixed(0); w.querySelector(".g").textContent = (sp * 1.5).toFixed(0); draw(i); };
  const setM = b => { w.querySelectorAll(".ae-h button").forEach(o => o.classList.toggle("on", o === b)); mult = { 10: .55, 50: .8, 120: 1 }[b.dataset.m]; pickH(sel); };
  w.querySelectorAll(".ae-h button").forEach(b => b.addEventListener("click", () => setM(b)));
  pickH(sel);
  if (ctl.demo) { let k = 0; const hs = [8, 11, 14, 3]; ctl.script([[1300, () => { const i = hs[k++ % hs.length]; ctl.tap(chart.children[i], () => pickH(i)); }], [1300, () => { const b = w.querySelectorAll(".ae-h button")[k % 3]; ctl.tap(b, () => setM(b)); }]]); }
};

/* ---------- Docra: scanner ---------- */
SIMS.docra = (s, ctl) => {
  s.style.background = "#000"; s.style.color = "#fff";
  chrome(s);
  const w = el("div", "dc");
  w.innerHTML = `<div class="dc-view"><div class="dc-desk"></div><div class="dc-doc"><b>Rental agreement</b><i></i><i></i><i class="s"></i><i></i><i></i><i class="s"></i><i></i><i></i></div><svg class="dc-edge" viewBox="0 0 360 600"><polygon points="70,150 296,132 312,470 58,488"/></svg><p class="dc-hint">Hold steady</p></div>
  <div class="dc-bar"><span class="dc-n">2 pages</span><button class="dc-shot" aria-label="Scan"></button><span class="dc-mode">Auto</span></div>
  <div class="dc-out"><div class="dc-page"><b>Rental agreement</b><i></i><i></i><i class="s"></i><i></i><i></i><i class="s"></i><i></i></div><p>Saved as PDF · searchable · no watermark</p><div class="dc-acts"><button>Share</button><button>Word</button><button>Done</button></div></div>`;
  s.append(w);
  let n = 2;
  const shot = () => { w.classList.add("flash"); ctl.t(() => { w.classList.remove("flash"); w.classList.add("done"); w.querySelector(".dc-n").textContent = `${++n} pages`; }, 260); ctl.t(() => w.classList.remove("done"), ctl.demo ? 2200 : 2600); };
  w.querySelector(".dc-shot").addEventListener("click", shot);
  w.querySelectorAll(".dc-acts button").forEach(b => b.addEventListener("click", () => w.classList.remove("done")));
  ctl.loop((dt, t) => { const e = w.querySelector(".dc-edge polygon"); const j = Math.sin(t * 2) * 2; e.setAttribute("points", `${70 + j},${150 - j} ${296 + j},${132 + j} ${312 - j},${470 + j} ${58 - j},${488 - j}`); });
  if (ctl.demo) ctl.script([[1500, () => ctl.tap(w.querySelector(".dc-shot"), shot)], [2800, () => {}]], 200);
};

/* ---------- Saldra: stock and accounting ---------- */
SIMS.saldra = (s, ctl) => {
  s.style.background = "#060c06"; s.style.color = "#edf6e8";
  chrome(s);
  const w = el("div", "sa");
  w.innerHTML = `<header><b>Sandėlis</b><span>UAB Medžio darbai</span></header>
  <div class="sa-kpi"><div><small>Balance</small><b>€18 420</b><span class="up">+4.2 %</span></div><div><small>To collect</small><b>€3 160</b><span>5 invoices</span></div></div>
  <canvas class="sa-chart" width="640" height="200"></canvas>
  <ul class="sa-list"></ul><button class="sa-scan">Scan barcode</button><div class="sa-beam"></div>`;
  s.append(w);
  const items = [["Pušies tašas 45×95", "TAŠ-45", 128, "vnt."], ["Medsraigčiai 5×80", "MS-580", 3400, "vnt."], ["OSB 12 mm", "OSB-12", 46, "lap."], ["Klijai D3", "KL-D3", 18, "but."]];
  const ul = w.querySelector(".sa-list");
  const draw = hi => { ul.innerHTML = items.map((it, i) => `<li class="${i === hi ? "bump" : ""}"><div><b>${it[0]}</b><small>${it[1]}</small></div><span>${it[2].toLocaleString("lt-LT")} ${it[3]}</span></li>`).join(""); };
  draw(-1);
  const scan = () => { w.classList.add("scanning"); ctl.t(() => { w.classList.remove("scanning"); const i = Math.floor(Math.random() * items.length); items[i][2] += i === 1 ? 200 : 1; draw(i); }, 700); };
  w.querySelector(".sa-scan").addEventListener("click", scan);
  const cv = w.querySelector(".sa-chart"), x = cv.getContext("2d"), vals = [12, 13, 12.6, 14, 15.2, 14.8, 16.1, 17, 16.6, 18.4];
  x.strokeStyle = "#8fdc6a"; x.lineWidth = 4; x.beginPath(); vals.forEach((v, i) => { const px = 10 + i * 68, py = 190 - (v - 10) * 18; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
  const gr = x.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "rgba(143,220,106,.35)"); gr.addColorStop(1, "rgba(143,220,106,0)"); x.lineTo(622, 200); x.lineTo(10, 200); x.fillStyle = gr; x.fill();
  if (ctl.demo) ctl.script([[1600, () => ctl.tap(w.querySelector(".sa-scan"), scan)]]);
};

/* ---------- Kithe: tiny pixel civilization ---------- */
SIMS.kithe = (s, ctl) => {
  s.style.background = "#22225a";
  const c = el("canvas", "kt-cv"); c.width = 72; c.height = 156; s.append(c);
  const x = c.getContext("2d"); x.imageSmoothingEnabled = false;
  chrome(s);
  const hud = el("div", "kt-hud", `<b>Year 34</b><span>Meadow · 12 kithlings</span>`); s.append(hud);
  const sign = el("p", "kt-say"); s.append(sign);
  const kin = [];
  for (let i = 0; i < 7; i++) kin.push({ x: rnd(8, 64), dir: Math.random() < .5 ? -1 : 1, sp: rnd(2, 6), sit: i < 2, hue: ["#ffc49a", "#f3b07c", "#ffd7b0"][i % 3], ph: rnd(0, 6) });
  const says = ["Ro found a new berry.", "Two kithlings got married.", "The fire keeper stayed up.", "A baby was born: Mili.", "Someone named the river."];
  let si = 0;
  ctl.iv(() => { sign.textContent = says[si++ % says.length]; sign.classList.remove("on"); void sign.offsetWidth; sign.classList.add("on"); }, 3200);
  const tap = e => { const [px] = pos(s, e); kin.push({ x: px / 5, dir: 1, sp: 4, sit: false, hue: "#ffe0c0", ph: 0, born: 1 }); if (kin.length > 14) kin.splice(2, 1); sign.textContent = "A new kithling arrived."; sign.classList.remove("on"); void sign.offsetWidth; sign.classList.add("on"); };
  if (!ctl.demo) s.addEventListener("click", tap);
  ctl.loop((dt, t) => {
    const sky = x.createLinearGradient(0, 0, 0, 100); sky.addColorStop(0, "#22225a"); sky.addColorStop(.6, "#6c3a78"); sky.addColorStop(.85, "#f28e78"); sky.addColorStop(1, "#ffd9a0");
    x.fillStyle = sky; x.fillRect(0, 0, 72, 156);
    x.fillStyle = "#fff8e0"; [[8, 10], [30, 6], [55, 14], [64, 4], [18, 22]].forEach(([a, b], i) => { if ((t * 2 + i) % 3 > .4) x.fillRect(a, b, 1, 1); });
    x.fillStyle = "#3d5b3a"; for (let i = 0; i < 72; i++) x.fillRect(i, 92 + Math.round(Math.sin(i / 9) * 3), 1, 10);
    x.fillStyle = "#5e8e46"; x.fillRect(0, 100, 72, 56); x.fillStyle = "#4f7c3a"; for (let i = 0; i < 40; i++) x.fillRect((i * 17) % 72, 104 + (i * 7) % 50, 1, 1);
    // tents
    const tent = (tx, ty) => { x.fillStyle = "#c9a26a"; for (let r = 0; r < 7; r++) x.fillRect(tx - r, ty + r, r * 2 + 1, 1); x.fillStyle = "#3a2618"; x.fillRect(tx, ty + 4, 1, 3); };
    tent(14, 96); tent(56, 98);
    // fire
    x.fillStyle = "#5a3a22"; x.fillRect(33, 113, 7, 1);
    const f = Math.sin(t * 12) > 0;
    x.fillStyle = "#ff8a2a"; x.fillRect(35, 110, 3, 3); x.fillStyle = "#ffd166"; x.fillRect(36, f ? 108 : 109, 1, 3);
    if (Math.sin(t * 7) > .3) { x.fillStyle = "rgba(255,210,120,.8)"; x.fillRect(36 + Math.round(Math.sin(t * 3)), 104 - (t * 6 % 6), 1, 1); }
    // kithlings
    for (const k of kin) {
      if (!k.sit) { k.x += k.dir * k.sp * dt; if (k.x < 4 || k.x > 68) k.dir *= -1; if (Math.random() < .004) k.dir *= -1; }
      const kx = Math.round(k.sit ? (k === kin[0] ? 30 : 42) : k.x), ky = k.sit ? 110 : 116 + (kin.indexOf(k) % 3) * 6, step = !k.sit && Math.floor(t * 6 + k.ph) % 2;
      x.fillStyle = "#2a1a2e"; x.fillRect(kx - 1, ky - 1, 5, 6);
      x.fillStyle = k.hue; x.fillRect(kx, ky, 3, 4);
      x.fillStyle = "#160c1c"; if (Math.sin(t * 1.3 + k.ph) > -.95) { x.fillRect(kx, ky + 1, 1, 1); x.fillRect(kx + 2, ky + 1, 1, 1); }
      x.fillStyle = "#4f9a3c"; x.fillRect(kx + 1, ky - 2, 1, 1);
      x.fillStyle = "#2a1a2e"; x.fillRect(kx + (step ? 0 : 1), ky + 5, 1, 1); x.fillRect(kx + (step ? 2 : 1), ky + 5, 1, 1);
    }
  });
};

/* ---------- Websites: browser frames ---------- */
SIMS.gramcoin = (s, ctl) => {
  s.style.background = "#050b14"; s.style.color = "#e8f2ff";
  const w = el("div", "gc");
  w.innerHTML = `<nav><b>gramcoin<span>.io</span></b><span>Guide</span><span>Wallets</span><span>Buy</span></nav>
  <section class="gc-hero"><div class="gc-coin"><i>G</i></div><h3>Gram, formerly Toncoin</h3><p>What it is, how to keep it safe, and where to buy it. In plain words.</p><button>Start the guide</button></section>
  <section class="gc-row"><div><b>1</b><span>What Gram is</span></div><div><b>2</b><span>Pick a wallet</span></div><div><b>3</b><span>Buy safely</span></div></section>
  <section class="gc-price"><span>GRAM</span><b>Live price</b><i class="up">updated each minute</i><canvas width="280" height="60"></canvas></section>`;
  s.append(w);
  const cv = w.querySelector("canvas"), x = cv.getContext("2d"); let pts = Array.from({ length: 40 }, (_, i) => 30 + Math.sin(i / 4) * 10 + rnd(-4, 4));
  ctl.iv(() => { pts.shift(); pts.push(Math.max(8, Math.min(52, pts[pts.length - 1] + rnd(-5, 5)))); x.clearRect(0, 0, 280, 60); x.strokeStyle = "#4db2ff"; x.lineWidth = 2; x.beginPath(); pts.forEach((v, i) => i ? x.lineTo(i * 7, 60 - v) : x.moveTo(0, 60 - v)); x.stroke(); }, 400);
  const coin = w.querySelector(".gc-coin");
  coin.addEventListener("click", () => { coin.classList.remove("flip"); void coin.offsetWidth; coin.classList.add("flip"); });
  if (ctl.demo) ctl.iv(() => { coin.classList.remove("flip"); void coin.offsetWidth; coin.classList.add("flip"); }, 3000);
};
SIMS.pasistatyk = (s, ctl) => {
  s.style.background = "#f6f1ea"; s.style.color = "#2a2118";
  const w = el("div", "ps");
  w.innerHTML = `<nav><b>pasistatyk<span>.lt</span></b><span>Maketas</span><span>Skaičiuoklės</span></nav>
  <div class="ps-stage"><canvas width="560" height="380"></canvas><div class="ps-cost"><small>Namo kaina</small><b>€ 142 000</b><span class="a">96 m²</span></div></div>
  <div class="ps-ctl"><label>Plotis<input type="range" min="7" max="14" value="10"></label><label>Ilgis<input type="range" min="7" max="16" value="12"></label><button class="ps-floor">+ Aukštas</button></div>`;
  s.append(w);
  const cv = w.querySelector("canvas"), x = cv.getContext("2d"), [rw, rl] = w.querySelectorAll("input"), cost = w.querySelector(".ps-cost b"), area = w.querySelector(".ps-cost .a");
  let floors = 1;
  const iso = (a, b, z) => [280 + (a - b) * 13, 230 + (a + b) * 6.5 - z * 13];
  const poly = (pts, f) => { x.fillStyle = f; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.strokeStyle = "rgba(40,30,20,.35)"; x.stroke(); };
  const draw = () => {
    const a = +rw.value, b = +rl.value, hgt = 3 * floors; x.clearRect(0, 0, 560, 380);
    poly([iso(-3, -3, 0), iso(a + 3, -3, 0), iso(a + 3, b + 3, 0), iso(-3, b + 3, 0)], "#cfdcb8");
    poly([iso(0, b, 0), iso(a, b, 0), iso(a, b, hgt), iso(0, b, hgt)], "#e9dccb");
    poly([iso(a, 0, 0), iso(a, b, 0), iso(a, b, hgt), iso(a, 0, hgt)], "#d8c7b0");
    const r = hgt + 3; poly([iso(0, b, hgt), iso(a, b, hgt), iso(a, b / 2, r), iso(0, b / 2, r)], "#7d4b3a"); poly([iso(a, 0, hgt), iso(a, b, hgt), iso(a, b / 2, r)], "#6a3e30");
    for (let f = 0; f < floors; f++) for (let i = 1; i < a; i += 3) poly([iso(i, b, 1 + f * 3), iso(i + 1.4, b, 1 + f * 3), iso(i + 1.4, b, 2.2 + f * 3), iso(i, b, 2.2 + f * 3)], "#9fc3dd");
    const m2 = a * b * floors; area.textContent = `${m2} m²`; cost.textContent = "€ " + (Math.round(m2 * 1480 / 1000) * 1000).toLocaleString("lt-LT");
  };
  draw(); [rw, rl].forEach(r => r.addEventListener("input", draw));
  w.querySelector(".ps-floor").addEventListener("click", () => { floors = floors === 1 ? 2 : 1; w.querySelector(".ps-floor").textContent = floors === 1 ? "+ Aukštas" : "− Aukštas"; draw(); });
  if (ctl.demo) { let k = 0; ctl.script([[1200, () => { rw.value = 8 + (k % 5); draw(); }], [1200, () => { rl.value = 9 + (k++ % 6); draw(); }], [1400, () => ctl.tap(w.querySelector(".ps-floor"), () => w.querySelector(".ps-floor").click())]]); }
};
SIMS.septikai = (s, ctl) => {
  s.style.background = "#f2f6f3"; s.style.color = "#142019";
  const w = el("div", "se");
  w.innerHTML = `<nav><b>septikai<span>.lt</span></b><span>Sistemos</span><span>Kainos</span></nav>
  <div class="se-plot"><div class="se-house">Namas</div><div class="se-well">Šulinys</div><div class="se-tank" title="Drag me">Valymo įrenginys</div><svg class="se-lines"></svg></div>
  <div class="se-rules"><p class="r1"><i></i>Iki namo <b></b> (min 5 m)</p><p class="r2"><i></i>Iki šulinio <b></b> (min 15 m)</p><p class="se-price">Biologinis valymas 5 GV · nuo €2 390</p></div>`;
  s.append(w);
  const plot = w.querySelector(".se-plot"), tank = w.querySelector(".se-tank"), house = w.querySelector(".se-house"), well = w.querySelector(".se-well"), svgL = w.querySelector(".se-lines");
  let tx = 220, ty = 240;
  const ctr = e => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2];
  const draw = () => {
    tank.style.left = tx + "px"; tank.style.top = ty + "px";
    const t = ctr(tank), h = ctr(house), wl = ctr(well), m = 0.1;
    const dh = Math.hypot(t[0] - h[0], t[1] - h[1]) * m, dw = Math.hypot(t[0] - wl[0], t[1] - wl[1]) * m;
    w.querySelector(".r1 b").textContent = dh.toFixed(1) + " m"; w.querySelector(".r2 b").textContent = dw.toFixed(1) + " m";
    w.querySelector(".r1").className = "r1 " + (dh >= 5 ? "ok" : "no"); w.querySelector(".r2").className = "r2 " + (dw >= 15 ? "ok" : "no");
    svgL.innerHTML = `<line x1="${t[0]}" y1="${t[1]}" x2="${h[0]}" y2="${h[1]}" class="${dh >= 5 ? "ok" : "no"}"/><line x1="${t[0]}" y1="${t[1]}" x2="${wl[0]}" y2="${wl[1]}" class="${dw >= 15 ? "ok" : "no"}"/>`;
  };
  ctl.t(draw, 30);
  if (!ctl.demo) {
    let d = null; tank.style.touchAction = "none";
    tank.addEventListener("pointerdown", e => { tank.setPointerCapture(e.pointerId); d = pos(s, e).concat([tx, ty]); });
    tank.addEventListener("pointermove", e => { if (!d) return; const p = pos(s, e); tx = Math.max(0, Math.min(plot.offsetWidth - tank.offsetWidth, d[2] + p[0] - d[0])); ty = Math.max(0, Math.min(plot.offsetHeight - tank.offsetHeight, d[3] + p[1] - d[1])); draw(); });
    tank.addEventListener("pointerup", () => d = null);
  } else { const spots = [[220, 240], [120, 150], [40, 300], [230, 90]]; let k = 0; ctl.script([[1500, () => { [tx, ty] = spots[++k % spots.length]; tank.classList.add("mv"); draw(); }]]); }
};

/* ---------- Element 19: the mystery ---------- */
SIMS.next = (s, ctl) => {
  s.style.background = "#050400"; s.style.color = "#f5d77a";
  const w = el("div", "nx", `<i class="nx-bat"><i></i></i><p class="nx-code"></p><small>tap to decode</small>`); s.append(w);
  const hint = "It wakes when you plug in.", glyph = "▚▞▙▟▛▜░▒▓◆◇○●";
  let shown = 0;
  const p = w.querySelector(".nx-code");
  ctl.iv(() => { p.textContent = [...hint].map((ch, i) => i < shown || ch === " " ? ch : glyph[Math.floor(Math.random() * glyph.length)]).join(""); }, 90);
  const dec = () => { shown = Math.min(hint.length, shown + 6); w.classList.toggle("lit", shown >= hint.length); };
  if (!ctl.demo) w.addEventListener("click", dec);
  else ctl.script([[1500, dec], [1000, dec], [1000, dec], [1000, dec], [1000, dec], [2500, () => { shown = 0; w.classList.remove("lit"); }]], 200);
};

/* ---------- Sealed: an app still in the lab, no footage yet ---------- */
// A blueprint of the app: its symbol drawn in light, a scan line, and its specs decoding one by one.
// The visitor drags a lens over the blueprint and taps to decode the next spec.
SIMS.sealed = (s, ctl) => {
  const a = s._app || {};
  const st = (window.MLABS_STORY || {})[a.id] || {};
  const specs = (st.feats || [a.what || ""]).slice(0, 4);
  const glyph = "01#%&*+=<>/\\|[]{}";
  s.style.background = "#020203";
  const w = el("div", "sl", `<div class="sl-grid"></div><div class="sl-lens"></div>
    <div class="sl-core"><i class="sl-ring r1"></i><i class="sl-ring r2"></i><b class="sl-sym">${a.sym || "?"}</b></div>
    <p class="sl-tag">IN THE LAB</p><p class="sl-name">${a.name || ""}</p><ul class="sl-specs"></ul><i class="sl-scan"></i>
    <small class="sl-hint">${ctl.demo ? "" : "Drag to look closer. Tap to decode."}</small>`);
  s.append(w);
  const ul = w.querySelector(".sl-specs");
  const rows = specs.map(t => { const li = el("li"); ul.append(li); return { t, li, shown: 0 }; });
  let open = 0;
  ctl.iv(() => rows.forEach((r, i) => {
    if (i > open) { r.li.textContent = ""; return; }
    if (r.shown < r.t.length) r.shown = Math.min(r.t.length, r.shown + 3);
    r.li.textContent = [...r.t].map((c, k) => k < r.shown || c === " " ? c : glyph[(Math.random() * glyph.length) | 0]).join("");
    r.li.classList.toggle("on", r.shown >= r.t.length);
  }), 50);
  const next = () => { if (open < rows.length - 1) open++; else { open = 0; rows.forEach(r => r.shown = 0); } };
  const lens = w.querySelector(".sl-lens");
  const move = e => { const r = w.getBoundingClientRect(); lens.style.left = ((e.clientX - r.left) / r.width * 100) + "%"; lens.style.top = ((e.clientY - r.top) / r.height * 100) + "%"; w.classList.add("looking"); };
  if (!ctl.demo) { w.addEventListener("pointermove", move); w.addEventListener("pointerdown", move); w.addEventListener("click", next); }
  ctl.script([[1500, next], [1500, next], [1500, next], [3000, next]], 300);
};

window.MLABS_SIMS = { SIMS, makeCtl, W, H };
})();
