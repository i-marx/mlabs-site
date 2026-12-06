(() => {
const APPS = window.MLABS_APPS;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DPR = Math.min(devicePixelRatio || 1, 2);
const $ = s => document.querySelector(s);

function fit(cv) {
  const r = cv.getBoundingClientRect();
  cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
  const c = cv.getContext("2d"); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  return { c, w: r.width, h: r.height };
}

/* ---------- hero: the dot is a metronome, its rings keep your rhythm ---------- */
const hero = $(".hero"), rc = $("#ripple"), dot = $("#dot");
let H = fit(rc), sources = [], heroOn = true;
function dotPos() {
  const a = dot.getBoundingClientRect(), b = rc.getBoundingClientRect();
  return { x: a.left - b.left + a.width * .5, y: a.top - b.top + a.height * .78 };
}
function addSource(x, y, hue) { sources.push({ x, y, born: performance.now(), hue }); if (sources.length > 14) sources.shift(); }
hero.addEventListener("pointerdown", e => {
  if (e.target === dot) return;
  const b = rc.getBoundingClientRect();
  addSource(e.clientX - b.left, e.clientY - b.top, APPS[Math.floor(Math.random() * APPS.length)].hue);
  $("#hint").classList.add("gone");
});
addEventListener("resize", () => { H = fit(rc); if (spec.app) spec.size(); });
new IntersectionObserver(([en]) => { heroOn = en.isIntersecting; if (heroOn) requestAnimationFrame(drawHero); }).observe(hero);

// Beats: every ring that leaves the dot. pattern = gaps in seconds, looped. v = ring speed px/s.
const TONARO = 318;
let pattern = [2.1], pi = 0, speed = 22, beats = [], loudUntil = 0, taps = [];
let nextBeat = performance.now();
(() => { // fill the screen with the resting rings at load
  const back = Math.hypot(innerWidth, innerHeight) / speed * 1000;
  for (let t = nextBeat - back; t < nextBeat; t += 2100) beats.push({ t, v: speed });
})();
// Easter egg: once a beat is set, the tab's favicon dot blinks with it.
const fav = document.querySelector('link[rel="icon"]'), favRest = fav ? fav.href : "";
const favSvg = (c, r) => "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#000"/><text x="9" y="46" font-family="system-ui,sans-serif" font-weight="800" font-size="40" fill="#f4f4f1">m</text><circle cx="50" cy="42" r="' + r + '" fill="' + c + '"/></svg>');
const favOn = favSvg("hsl(318,80%,72%)", 8), favAcc = favSvg("#f4f4f1", 9);
let favT = 0;
function blinkFav(accent) {
  if (!fav || pattern.length < 2) return;
  fav.href = accent ? favAcc : favOn; clearTimeout(favT);
  favT = setTimeout(() => { fav.href = favRest; }, 140);
}
function beat(t, loud, accent) {
  beats.push({ t, v: speed, loud, accent });
  if (performance.now() - t < 200) blinkFav(accent);
  if (loud) { click(accent); dot.classList.remove("hit"); void dot.offsetWidth; dot.classList.add("hit"); }
}
function onDot(e) {
  e.preventDefault(); e.stopPropagation();
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2500) taps = [];
  taps.push(now);
  if (taps.length > 9) taps.shift();
  $("#hint").classList.add("gone");
  if (taps.length === 1) { // a single tap: one tick, rings carry on as they were
    speed = Math.max(speed, 22);
    beat(now, true, true);
  } else {
    const gaps = taps.slice(1).map((x, i) => Math.min(2.5, Math.max(.12, (x - taps[i]) / 1000)));
    pattern = gaps; pi = 0; speed = 95;
    beat(now, true, false);
    nextBeat = now + pattern[0] * 1000;
    loudUntil = now + 15000;
  }
  if (reduce) requestAnimationFrame(drawHero);
}
dot.addEventListener("pointerdown", onDot);
dot.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") onDot(e); });

function drawHero(now) {
  const { c, w, h } = H; c.clearRect(0, 0, w, h);
  const d = dotPos(), maxR = Math.hypot(w, h);
  // keep the rhythm going: audible for 15 s after the last tap, silent rings forever after
  let guard = 0;
  while (nextBeat <= now && guard++ < 64) {
    const loud = nextBeat < loudUntil, accent = pattern.length > 1 && pi % pattern.length === 0;
    beat(nextBeat, loud && now - nextBeat < 120, accent);
    nextBeat += pattern[pi % pattern.length] * 1000; pi++;
  }
  beats = beats.filter(b => (now - b.t) / 1000 * b.v < maxR);
  for (const b of beats) {
    const r = (now - b.t) / 1000 * b.v; if (r < 0) continue;
    const fade = Math.max(0, 1 - r / (maxR * .7)); if (!fade) continue;
    if (b.loud) {
      c.lineWidth = b.accent ? 2.5 : 1.8;
      c.strokeStyle = b.accent ? `hsla(${TONARO},80%,68%,${.85 * fade})` : `rgba(244,244,241,${.7 * fade})`;
    } else {
      c.lineWidth = 1;
      c.strokeStyle = b.accent ? `hsla(${TONARO},70%,66%,${.3 * fade})` : `rgba(244,244,241,${.22 * fade})`;
    }
    c.beginPath(); c.arc(d.x, d.y, r, 0, 7); c.stroke();
  }
  // tapped ripples, in app colours, crossing the dot's rings
  sources = sources.filter(s => now - s.born < 6000);
  for (const s of sources) {
    const age = Math.max(0, now - s.born) / 1000;
    for (let k = 0; k < 5; k++) {
      const r = age * 170 - k * 26; if (r <= 0) continue;
      const a = Math.max(0, .55 * (1 - age / 6) * (1 - k / 5));
      c.strokeStyle = `hsla(${s.hue},75%,62%,${a})`; c.lineWidth = 1.5;
      c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.stroke();
    }
  }
  if (heroOn && (!reduce || now < loudUntil)) requestAnimationFrame(drawHero);
}
requestAnimationFrame(drawHero);

/* ---------- the apps: a shelf of rendered icons, websites as a quiet list ---------- */
const grid = $("#elements"), webList = $("#websites");
const ICON = id => "icons/" + id + ".webp";
const tiles = [];
APPS.forEach((a, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("role", "listitem");
  b.style.setProperty("--h", a.hue); b.style.setProperty("--s", (a.sat ?? 62) + "%");
  b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "specimen");
  const st = a.mystery ? "In the lab" : a.web ? (a.status === "live" ? "Live" : "Soon") : { live: "On Google Play", test: "In testing", soon: "Coming soon" }[a.status];
  b.setAttribute("aria-label", `${a.name}, ${st}`);
  if (a.web) {
    b.className = "site";
    b.innerHTML = `<span class="site-name">${a.name}</span><span class="site-what">${a.short || ""}</span><span class="site-st ${a.status}">${st}</span>`;
    webList.append(b);
  } else {
    b.className = "app" + (a.mystery ? " mystery" : "");
    b.innerHTML = `<span class="app-ico"><img src="${ICON(a.id)}" alt="" width="256" height="256" loading="lazy" decoding="async"></span><span class="app-name">${a.mystery ? "?" : a.name}</span><span class="app-st ${a.status}">${st}</span>`;
    grid.append(b);
  }
  b.addEventListener("click", () => spec.app === a ? spec.close() : spec.open(a, b));
  tiles[i] = b;
});

// privacy links in the footer
const pl = $("#privacy-links");
APPS.filter(a => ["terra", "m-dot", "m-dash", "tremo", "vocra", "zenataro", "qodra", "tonaro", "siderel", "aerivo", "docra", "billeva"].includes(a.id)).forEach(a => {
  const li = document.createElement("li");
  li.innerHTML = `<a href="${a.id}/privacy/">${a.name}</a>`; pl.append(li);
});

/* ---------- specimen panel ---------- */
const S = $("#specimen"), sc = $("#spec-canvas"), sin = $("#spec-input");
const spec = {
  app: null, btn: null, toy: null, raf: 0, ptr: { x: -1, y: -1, down: false, vx: 0, vy: 0, t: 0 },
  open(a, btn) {
    if (this.btn) this.btn.setAttribute("aria-expanded", "false");
    this.app = a; this.btn = btn; btn.setAttribute("aria-expanded", "true");
    { // open the panel right under the tapped row, so it never lands far away on a phone
      let end = btn;
      while (end.nextElementSibling && end.nextElementSibling !== S && end.nextElementSibling.offsetTop === btn.offsetTop) end = end.nextElementSibling;
      if (end.nextElementSibling !== S) end.after(S);
    }
    S.hidden = false; S.style.setProperty("--h", a.hue); S.style.setProperty("--s", (a.sat ?? 62) + "%");
    S.style.animation = "none"; S.offsetHeight; S.style.animation = "";
    $("#spec-symbol").textContent = a.fam;
    $("#spec-name").textContent = a.name;
    try { history.replaceState(null, "", "#" + a.id); } catch (e) {}
    $("#spec-what").textContent = a.what;
    $("#spec-try").textContent = a.tryText;
    const st = a.mystery ? "In the lab, not announced" : a.web ? (a.status === "live" ? "Live" : "Being built, not public yet") : { live: "On Google Play", test: "In closed testing, coming to Google Play", soon: "Being built, coming to Google Play" }[a.status];
    $("#spec-facts").innerHTML = `<dt>Price</dt><dd>${a.price}</dd><dt>Status</dt><dd>${st}</dd>${a.web || a.mystery ? "" : "<dt>Ads</dt><dd>None</dd>"}`;
    {
      const play = a.play || (a.status === "live" && a.pkg ? `https://play.google.com/store/apps/details?id=${a.pkg}` : "");
      const btns = [];
      if (play) btns.push(`<a class="btn" href="${play}" target="_blank" rel="noopener noreferrer">Get it on Google Play</a>`);
      if (a.url) btns.push(`<a class="btn" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit ${a.name}</a>`);
      if (a.site) btns.push(`<a class="btn ghost" href="${a.site}" target="_blank" rel="noopener noreferrer">${a.site.replace("https://", "")}</a>`);
      if (a.mystery) btns.push(`<span class="note">Think you know what it is? Tell us at <a href="mailto:hello@mlabs.lt?subject=Element%2019">hello@mlabs.lt</a>.</span>`);
      if (!btns.length) btns.push(a.web
        ? `<span class="note">Not public yet. Want an early look? Write to <a href="mailto:hello@mlabs.lt?subject=${encodeURIComponent(a.name)}">hello@mlabs.lt</a>.</span>`
        : `<span class="note">Coming to Google Play. Want to test it first? Write to <a href="mailto:hello@mlabs.lt?subject=${encodeURIComponent(a.name + " tester")}">hello@mlabs.lt</a>.</span>`);
      $("#spec-cta").innerHTML = btns.join(" ");
    }
    sin.hidden = !a.input; sin.value = ""; if (a.input) sin.placeholder = a.input;
    cancelAnimationFrame(this.raf);
    this.size();
    this.toy = TOYS[a.toy](a);
    const loop = now => { this.toy.draw(now / 1000); if (!reduce) this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
    if (reduce) setTimeout(() => this.toy.draw(performance.now() / 1000), 50);
    // keep the panel in view under the tapped row
    const r = S.getBoundingClientRect();
    if (r.top > innerHeight * .7 || r.bottom > innerHeight) S.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  },
  close() {
    cancelAnimationFrame(this.raf); this.toy?.stop?.();
    S.hidden = true; this.btn?.setAttribute("aria-expanded", "false"); this.btn?.focus();
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    this.app = this.btn = this.toy = null;
  },
  size() { this.C = fit(sc); }
};
$("#spec-close").addEventListener("click", () => spec.close());
addEventListener("keydown", e => {
  if (e.key === "Escape" && spec.app) return spec.close();
  const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (typing || e.metaKey || e.ctrlKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key)) return;
  // Easter eggs: type an app's name anywhere (terra, tremo, siderel...) and its element opens; a lone S shuffles.
  const now = performance.now();
  if (now - typed.t > 1500) typed.s = "";
  typed.s = (typed.s + e.key.toLowerCase()).slice(-12); typed.t = now;
  clearTimeout(typed.h);
  const hit = APPS.findIndex(a => { const n = String(a.name || "").toLowerCase().replace(/[^a-z]/g, ""); return n.length >= 4 && typed.s.endsWith(n); });
  if (hit >= 0) { typed.s = ""; return show(hit); }
  if (typed.s === "s") typed.h = setTimeout(() => { if (typed.s !== "s") return; typed.s = ""; let i; do { i = Math.floor(Math.random() * APPS.length); } while (APPS.length > 1 && APPS[i] === spec.app); show(i); }, 600);
});
const typed = { s: "", t: 0, h: 0 };
function show(i) { spec.open(APPS[i], tiles[i]); S.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
const P = spec.ptr;
function pt(e) { const b = sc.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
sc.addEventListener("pointermove", e => {
  const [x, y] = pt(e), now = performance.now(), dt = Math.max(1, now - P.t);
  if (P.x >= 0) { P.vx = (x - P.x) / dt; P.vy = (y - P.y) / dt; }
  P.x = x; P.y = y; P.t = now; spec.toy?.move?.(x, y);
});
sc.addEventListener("pointerdown", e => { sc.setPointerCapture(e.pointerId); const [x, y] = pt(e); P.x = x; P.y = y; P.down = true; spec.toy?.down?.(x, y); });
sc.addEventListener("pointerup", () => { P.down = false; spec.toy?.up?.(); });
sc.addEventListener("pointerleave", () => { if (!P.down) { P.x = P.y = -1; } });
sin.addEventListener("input", () => spec.toy?.text?.(sin.value));

function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1)), i = APPS.findIndex(a => a.id === id);
  if (i >= 0 && spec.app !== APPS[i]) { spec.open(APPS[i], tiles[i]); S.scrollIntoView({ block: "center" }); }
}
addEventListener("hashchange", fromHash);
setTimeout(fromHash, 60);

/* ---------- the sky follows the visitor's clock ---------- */
(() => {
  const sky = $("#sky");
  const paint = () => {
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
    // dawn 5-8 warm, day 8-17 pale blue, dusk 17-20 orange-violet, night none
    let c = "#000", o = 0;
    if (h >= 5 && h < 8) { c = "hsl(28 80% 45%)"; o = .35 * Math.sin((h - 5) / 3 * Math.PI); }
    else if (h >= 8 && h < 17) { c = "hsl(205 60% 40%)"; o = .18 + .1 * Math.sin((h - 8) / 9 * Math.PI); }
    else if (h >= 17 && h < 20.5) { c = "hsl(18 85% 42%)"; o = .4 * Math.sin((h - 17) / 3.5 * Math.PI) + .05; }
    sky.style.setProperty("--sky-c", c); sky.style.setProperty("--sky-o", o.toFixed(2));
    document.documentElement.dataset.daypart = h >= 5 && h < 8 ? "dawn" : h < 17 && h >= 8 ? "day" : h >= 17 && h < 20.5 ? "dusk" : "night";
  };
  paint(); setInterval(paint, 60000);
})();

/* ---------- studio pulse ---------- */
(() => {
  const list = $("#pulse-list"), ago = $("#pulse-ago");
  const rel = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  fetch("pulse.json", { cache: "no-store" }).then(r => r.json()).then(items => {
    items.sort((a, b) => new Date(b.t) - new Date(a.t));
    list.innerHTML = "";
    for (const it of items.slice(0, 8)) {
      const li = document.createElement("li"), tm = document.createElement("time");
      const d = new Date(it.t); tm.dateTime = it.t;
      tm.textContent = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      li.append(tm, document.createTextNode(it.what)); list.append(li);
    }
    const last = new Date(items[0].t).getTime();
    const tick = () => { ago.textContent = `Last change ${rel(last)}`; };
    tick(); setInterval(tick, 60000);
  }).catch(() => {});
})();

/* ---------- toys ---------- */
const col = (a, l = 62, al = 1) => `hsla(${a.hue},${a.sat ?? 70}%,${l}%,${al})`;
const ink = (al = 1) => `rgba(244,244,241,${al})`;
const ctx = () => spec.C;
function clear() { const { c, w, h } = ctx(); c.clearRect(0, 0, w, h); return ctx(); }
function txt(c, s, x, y, size, color, weight = 500, align = "center") {
  c.font = `${weight} ${size}px "Bricolage Grotesque",system-ui,sans-serif`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(s, x, y);
}
let audio;
function click(hi) {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = hi ? 1760 : 1100; g.gain.setValueAtTime(.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .05);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .06);
  } catch (e) {}
}

const TOYS = {
  cipher(a) {
    const msg = "It wakes when you plug in.", glyphs = "∆◊○□×+=#%&@?!/<>";
    let known = 0, last = 0;
    return {
      down() { known = Math.min(msg.length, known + 4 + Math.floor(Math.random() * 3)); last = performance.now(); },
      draw(t) {
        const { c, w, h } = clear(), cx = w / 2;
        // battery that fills as the hint decodes
        const bw = Math.min(w * .5, 260), bh = bw * .38, bx = cx - bw / 2, by = h * .2;
        c.strokeStyle = col(a, 70); c.lineWidth = 2.5; c.beginPath(); c.roundRect(bx, by, bw, bh, 8); c.stroke();
        c.fillStyle = col(a, 70); c.fillRect(bx + bw + 3, by + bh * .3, 8, bh * .4);
        const k = known / msg.length;
        const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, col(a, 40)); g.addColorStop(1, col(a, 70));
        c.fillStyle = g; c.fillRect(bx + 6, by + 6, (bw - 12) * k, bh - 12);
        if (k >= 1) { const p = .5 + .5 * Math.sin(t * 6); c.fillStyle = col(a, 85, .15 + .2 * p); c.fillRect(bx + 6, by + 6, bw - 12, bh - 12); }
        txt(c, `${Math.round(k * 100)}%`, cx, by + bh / 2, bh * .32, k > .5 ? "#120e02" : col(a, 80), 760);
        // the hint, scrambled where still unknown
        let out = "";
        for (let i = 0; i < msg.length; i++) out += i < known || msg[i] === " " ? msg[i] : glyphs[(Math.floor(t * 14) + i * 7) % glyphs.length];
        txt(c, out, cx, h * .7, Math.min(26, w / 18), k >= 1 ? col(a, 82) : ink(.85), 650);
        if (k >= 1) txt(c, "More soon.", cx, h * .7 + 34, 13, ink(.5));
      }
    };
  },
  coin(a) {
    let ang = 0, spin = 0, drag = null, flips = 0;
    return {
      down(x) { drag = x; }, up() { if (Math.abs(spin) < .05) spin = .5; drag = null; },
      move(x) { if (drag !== null) { spin = (x - drag) * .02; drag = x; } },
      draw() {
        const { c, w, h } = clear(), cx = w / 2, cy = h / 2 + 6, R = Math.min(w, h) * .3;
        ang += spin; spin *= .985;
        const sx = Math.cos(ang), face = Math.cos(ang) >= 0;
        const g = c.createRadialGradient(cx - R * .3 * sx, cy - R * .3, R * .1, cx, cy, R);
        g.addColorStop(0, col(a, face ? 72 : 60)); g.addColorStop(1, col(a, face ? 38 : 28));
        c.save(); c.translate(cx, cy); c.scale(Math.max(.04, Math.abs(sx)), 1);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
        c.strokeStyle = col(a, 85, .6); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * .86, 0, 7); c.stroke();
        txt(c, face ? "Gram" : "TON", 0, 2, R * .42, "#04121c", 760);
        c.restore();
        // the edge
        c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(cx, cy + R + 22, R * .8, 8, 0, 0, 7); c.fill();
        txt(c, Math.abs(spin) > .02 ? "" : (face ? "Gram: the new name of Toncoin" : "Toncoin: the old name"), cx, h - 20, 13, ink(.6));
      }
    };
  },
  house(a) {
    let wd = 10, dp = 8, fl = 1, drag = null, base = null;
    return {
      down(x, y) { drag = [x, y]; base = [wd, dp]; const { h } = ctx(); if (y > h - 46) fl = fl === 1 ? 2 : 1; },
      up() { drag = null; },
      move(x, y) { if (drag) { wd = Math.max(6, Math.min(18, base[0] + (x - drag[0]) / 12)); dp = Math.max(6, Math.min(14, base[1] - (y - drag[1]) / 12)); } },
      draw(t) {
        const { c, w, h } = clear(), cx = w / 2, cy = h * .66, u = Math.min(w, h) / 34;
        const iso = (x, y, z) => [cx + (x - y) * u * .87, cy + (x + y) * u * .5 - z * u];
        const W = wd, D = dp, Hh = 3 * fl, poly = (pts, f, s) => { c.beginPath(); pts.forEach((p, i) => { const [X, Y] = iso(...p); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.stroke(); } };
        const ox = -W / 2, oy = -D / 2;
        poly([[ox - 4, oy - 4, 0], [ox + W + 4, oy - 4, 0], [ox + W + 4, oy + D + 4, 0], [ox - 4, oy + D + 4, 0]], col(a, 12), col(a, 30));
        poly([[ox, oy + D, 0], [ox + W, oy + D, 0], [ox + W, oy + D, Hh], [ox, oy + D, Hh]], col(a, 52), null);
        poly([[ox + W, oy, 0], [ox + W, oy + D, 0], [ox + W, oy + D, Hh], [ox + W, oy, Hh]], col(a, 40), null);
        poly([[ox, oy + D, Hh], [ox + W, oy + D, Hh], [ox + W, oy + D / 2, Hh + 3], [ox, oy + D / 2, Hh + 3]], col(a, 30), null);
        poly([[ox, oy, Hh], [ox + W, oy, Hh], [ox + W, oy + D / 2, Hh + 3], [ox, oy + D / 2, Hh + 3]], col(a, 22), null);
        poly([[ox + W, oy, Hh], [ox + W, oy + D, Hh], [ox + W, oy + D / 2, Hh + 3]], col(a, 46), null);
        for (let f = 0; f < fl; f++) for (let i = 1; i < W / 3; i++) { const z = f * 3 + 1; poly([[ox + i * 3 - .6, oy + D, z], [ox + i * 3 + .6, oy + D, z], [ox + i * 3 + .6, oy + D, z + 1.2], [ox + i * 3 - .6, oy + D, z + 1.2]], "rgba(255,240,200,.75)", null); }
        const area = W * D * fl;
        txt(c, `${W.toFixed(1)} x ${D.toFixed(1)} m, ${fl === 1 ? "one storey" : "two storeys"}`, 18, 58, 14, ink(.75), 500, "left");
        txt(c, `${Math.round(area)} m²`, 18, 88, 30, col(a, 70), 740, "left");
        txt(c, fl === 1 ? "Tap here for a second storey" : "Tap here for one storey", w / 2, h - 22, 12, ink(.5));
      }
    };
  },
  septic(a) {
    let tx = .7, ty = .7, drag = false;
    return {
      down(x, y) { const { w, h } = ctx(); if (Math.hypot(x - tx * w, y - ty * h) < 40) drag = true; },
      up() { drag = false; },
      move(x, y) { if (drag) { const { w, h } = ctx(); tx = Math.min(.92, Math.max(.08, x / w)); ty = Math.min(.9, Math.max(.12, y / h)); } },
      draw() {
        const { c, w, h } = clear(), m = Math.min(w, h) / 30;
        c.fillStyle = "hsl(110 25% 10%)"; c.fillRect(10, 10, w - 20, h - 20);
        c.strokeStyle = ink(.25); c.setLineDash([5, 5]); c.strokeRect(10, 10, w - 20, h - 20); c.setLineDash([]);
        const hx = w * .3, hy = h * .38, hw = m * 9, hh = m * 7;
        c.fillStyle = ink(.85); c.fillRect(hx - hw / 2, hy - hh / 2, hw, hh); txt(c, "House", hx, hy, 12, "#000", 600);
        const wx = w * .82, wy = h * .22; c.strokeStyle = "hsl(200 70% 65%)"; c.lineWidth = 2; c.beginPath(); c.arc(wx, wy, m * .9, 0, 7); c.stroke(); txt(c, "Well", wx, wy - m * 2, 11, "hsl(200 70% 75%)");
        const X = tx * w, Y = ty * h;
        const dH = Math.max(0, Math.hypot(Math.max(Math.abs(X - hx) - hw / 2, 0), Math.max(Math.abs(Y - hy) - hh / 2, 0))) / m, dW = Math.hypot(X - wx, Y - wy) / m;
        c.strokeStyle = ink(.35); c.lineWidth = 1; c.setLineDash([3, 4]);
        c.beginPath(); c.moveTo(X, Y); c.lineTo(Math.min(Math.max(X, hx - hw / 2), hx + hw / 2), Math.min(Math.max(Y, hy - hh / 2), hy + hh / 2)); c.stroke();
        c.beginPath(); c.moveTo(X, Y); c.lineTo(wx, wy); c.stroke(); c.setLineDash([]);
        c.fillStyle = col(a, drag ? 70 : 55); c.beginPath(); c.arc(X, Y, m * 1.4, 0, 7); c.fill();
        c.strokeStyle = col(a, 85); c.lineWidth = 2; c.stroke();
        txt(c, `${dH.toFixed(1)} m to the house`, 22, h - 48, 13, ink(.8), 500, "left");
        txt(c, `${dW.toFixed(1)} m to the well`, 22, h - 28, 13, "hsl(200 70% 75%)", 500, "left");
      }
    };
  },
  globe(a) {
    // dotted earth from a coarse land mask (lat bands, lon ranges)
    const land = [[70,[-160,-60],[-45,-20],[10,180]],[60,[-165,-55],[-10,180]],[50,[-130,-55],[-10,140]],[40,[-125,-70],[-10,45],[50,140]],[30,[-115,-80],[-15,35],[40,120]],[20,[-105,-75],[-17,55],[70,110]],[10,[-85,-60],[-15,50],[75,125]],[0,[-80,-35],[9,42],[95,135]],[-10,[-78,-35],[12,40],[115,150]],[-20,[-70,-40],[13,35],[115,150]],[-30,[-72,-50],[17,30],[115,153]],[-40,[-73,-62],[145,148],[172,176]]];
    const pts = [];
    for (const [lat, ...rs] of land) for (let la = lat; la > lat - 10; la -= 3.2) for (const [l0, l1] of rs) for (let lo = l0; lo < l1; lo += 3.2) pts.push([la * Math.PI / 180, lo * Math.PI / 180]);
    let rot = 0, spin = .25, drag = null;
    return {
      down(x) { drag = x; }, up() { drag = null; },
      move(x) { if (drag !== null) { spin = (x - drag) * .02; rot += (x - drag) * .01; drag = x; } },
      draw(t) {
        const { c, w, h } = clear(), R = Math.min(w, h) * .38, cx = w / 2, cy = h / 2 + 10;
        if (drag === null) { rot += spin * .016; spin += (.25 - spin) * .02; }
        const sun = t * .05;
        const g = c.createRadialGradient(cx - R * .3, cy - R * .3, R * .1, cx, cy, R);
        g.addColorStop(0, col(a, 14)); g.addColorStop(1, "#000");
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
        c.strokeStyle = col(a, 50, .35); c.stroke();
        for (const [la, lo] of pts) {
          const L = lo + rot, z = Math.cos(la) * Math.cos(L); if (z < 0) continue;
          const x = cx + R * Math.cos(la) * Math.sin(L), y = cy - R * Math.sin(la);
          const day = Math.cos(la) * Math.cos(L - sun - rot) > -.1;
          c.fillStyle = day ? col(a, 70, .4 + z * .6) : ink(.12 + z * .2);
          c.beginPath(); c.arc(x, y, 1 + z * 1.1, 0, 7); c.fill();
        }
      }
    };
  },
  mdot(a) {
    const names = ["Phone", "Messages", "Camera", "Maps", "Music", "Notes", "Clock", "Mail", "Photos", "Files", "Wallet", "Weather"];
    let hit = -1, hitT = 0;
    const cells = () => { const { w, h } = ctx(), cols = 4, s = Math.min(w / 6, h / 4.5); return names.map((n, i) => ({ n, x: w / 2 + ((i % cols) - 1.5) * s * 1.25, y: h / 2 + 18 + (Math.floor(i / cols) - 1) * s * 1.25, s })); };
    return {
      down(x, y) { cells().forEach((cl, i) => { if (Math.hypot(x - cl.x, y - cl.y) < cl.s * .5) { hit = i; hitT = performance.now(); } }); },
      draw() {
        const { c } = clear(), age = (performance.now() - hitT) / 1000;
        cells().forEach((cl, i) => {
          const on = i === hit && age < .8, k = on ? 1 + .12 * Math.sin(Math.min(1, age * 3) * Math.PI) : 1;
          const over = Math.hypot(P.x - cl.x, P.y - cl.y) < cl.s * .5;
          c.strokeStyle = ink(over || on ? 1 : .55); c.lineWidth = 1.5;
          c.beginPath(); c.arc(cl.x, cl.y, cl.s * .3 * k, 0, 7); if (on) { c.fillStyle = ink(1); c.fill(); } c.stroke();
          txt(c, cl.n[0], cl.x, cl.y + 1, cl.s * .24, on ? "#000" : ink(.9), 650);
          txt(c, cl.n, cl.x, cl.y + cl.s * .48, 11, ink(.5), 400);
        });
        if (hit >= 0 && age < 1.2) txt(c, `Opening ${names[hit]}`, ctx().w / 2, ctx().h - 22, 13, ink(.7 * (1 - age / 1.2)));
      }
    };
  },
  mdash(a) {
    const all = ["calendar", "camera", "chrome", "clock", "contacts", "drive", "files", "gmail", "maps", "messages", "music", "notes", "phone", "photos", "settings", "spotify", "telegram", "terra", "tremo", "weather", "youtube"];
    let q = "", blink = 0;
    return {
      text(v) { q = v.toLowerCase().trim(); },
      draw(t) {
        const { c, w, h } = clear();
        const list = all.filter(n => n.includes(q)).slice(0, 7);
        txt(c, new Date().toTimeString().slice(0, 5), 24, 40, 30, ink(1), 700, "left");
        list.forEach((n, i) => {
          const y = 86 + i * 26;
          if (q && n.startsWith(q)) { txt(c, q, 24, y, 17, ink(1), 600, "left"); c.font = `600 17px "Bricolage Grotesque"`; const qw = c.measureText(q).width; txt(c, n.slice(q.length), 24 + qw, y, 17, ink(.45), 400, "left"); }
          else txt(c, n, 24, y, 17, ink(i === 0 && q ? 1 : .55), 400, "left");
        });
        if (!list.length) txt(c, "no app called that", 24, 86, 15, ink(.4), 400, "left");
        if (!q && Math.floor(t * 2) % 2) txt(c, "_", 24, h * .78, 20, ink(.7), 400, "left");
      }
    };
  },
  wave(a) {
    const tips = ["Ask what they need first.", "Pause. Let them finish.", "Name the next step.", "Say the price, then stop.", "Repeat their words back."];
    let tip = 0, shown = -9;
    return {
      down() { tip = (tip + 1) % tips.length; shown = performance.now(); },
      move(x, y) { if (performance.now() - shown > 2500 && Math.abs(y - ctx().h / 2) < 40) { tip = (tip + 1) % tips.length; shown = performance.now(); } },
      draw(t) {
        const { c, w, h } = clear(), mid = h / 2;
        for (let i = 0; i < 64; i++) {
          const x = w * .08 + i * (w * .84 / 63);
          const near = P.x >= 0 ? Math.exp(-((x - P.x) ** 2) / 4000) : 0;
          const amp = (Math.sin(t * 3 + i * .45) * .5 + .5) * (Math.sin(t * 1.3 + i * .12) * .5 + .5) * h * .18 + near * h * .14 + 3;
          c.fillStyle = col(a, 55 + near * 25, .5 + near * .5);
          c.fillRect(x - 2, mid - amp, 4, amp * 2);
        }
        const age = (performance.now() - shown) / 1000;
        if (age < 2.6) {
          const al = Math.min(1, age * 4, (2.6 - age) * 2);
          c.fillStyle = col(a, 12, .92 * al); c.beginPath(); c.roundRect(w / 2 - 140, h * .78 - 20, 280, 40, 20); c.fill();
          txt(c, tips[tip], w / 2, h * .78, 15, ink(al), 500);
        }
      }
    };
  },
  shake(a) {
    let energy = 0, last = 0, flips = 0;
    return {
      move() { const sp = Math.hypot(P.vx, P.vy); if (sp > 1.6) { energy = Math.min(1, energy + sp * .03); } },
      draw() {
        const { c, w, h } = clear();
        energy *= .985; const on = energy > .5;
        if (on) {
          const g = c.createRadialGradient(w / 2, h * .25, 10, w / 2, h * .6, h);
          g.addColorStop(0, col(a, 85, .95)); g.addColorStop(.35, col(a, 60, .35)); g.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = g; c.beginPath(); c.moveTo(w / 2 - 22, h * .3); c.lineTo(w / 2 + 22, h * .3); c.lineTo(w, h); c.lineTo(0, h); c.fill();
        }
        // phone
        const jx = (Math.random() - .5) * energy * 8;
        c.strokeStyle = ink(.85); c.lineWidth = 2; c.beginPath(); c.roundRect(w / 2 - 28 + jx, h * .1, 56, 100, 10); c.stroke();
        c.fillStyle = on ? col(a, 85) : ink(.25); c.beginPath(); c.arc(w / 2 + jx, h * .1 + 14, 5, 0, 7); c.fill();
        c.fillStyle = ink(.15); c.fillRect(w * .2, h - 24, w * .6, 4);
        c.fillStyle = col(a, 65); c.fillRect(w * .2, h - 24, w * .6 * energy, 4);
        txt(c, on ? "Light on" : "Shake harder", w / 2, h - 44, 13, ink(.6));
      }
    };
  },
  prompter(a) {
    const script = "Good evening everyone. Thank you for coming tonight. We started with one small idea: apps that do one thing and do it well. No ads. No accounts. You pay once and it is yours. Tonight I want to show you what that looks like. The words move when I speak and wait when I stop.".split(" ");
    let pos = 0;
    return {
      draw(t) {
        const { c, w, h } = clear();
        if (P.down) pos += .05; if (pos > script.length) pos = 0;
        c.font = `600 22px "Bricolage Grotesque"`; c.textAlign = "left"; c.textBaseline = "middle";
        let x = 24, y = 48, lineH = 34;
        const lines = []; let cur = [];
        script.forEach((wd, i) => { const ww = c.measureText(wd + " ").width; if (x + ww > w - 24) { lines.push(cur); cur = []; x = 24; } cur.push([wd, i, x]); x += ww; });
        lines.push(cur);
        const curLine = lines.findIndex(l => l.some(([, i]) => i >= Math.floor(pos)));
        const off = Math.max(0, curLine - 1) * lineH;
        lines.forEach((l, li) => l.forEach(([wd, i, xx]) => { const yy = y + li * lineH - off; if (yy < 10 || yy > h - 30) return; c.fillStyle = i < pos ? ink(.3) : Math.floor(pos) === i ? col(a, 66) : ink(.95); c.fillText(wd, xx, yy); }));
        c.fillStyle = P.down ? col(a, 60) : ink(.2); c.beginPath(); c.arc(w / 2, h - 22, P.down ? 9 + Math.sin(t * 12) * 2 : 7, 0, 7); c.fill();
      }
    };
  },
  lock(a) {
    let hold = 0, locked = 0;
    return {
      down() { if (locked) locked = 0; },
      draw(t) {
        const { c, w, h } = clear(), cx = w / 2, cy = h / 2 + 6, R = Math.min(w, h) * .28;
        if (P.down && !locked) hold = Math.min(1, hold + .012); else if (!locked) hold = Math.max(0, hold - .03);
        if (hold >= 1 && !locked) { locked = performance.now(); hold = 0; }
        c.lineWidth = 6; c.strokeStyle = ink(.1); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
        c.strokeStyle = col(a, 62); c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2); c.stroke();
        if (locked) {
          const left = Math.max(0, 25 * 60 - Math.floor((performance.now() - locked) / 1000));
          c.fillStyle = col(a, 62); c.beginPath(); c.arc(cx, cy, R - 10, 0, 7); c.fill();
          txt(c, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, cx, cy - 6, R * .42, "#000", 700);
          txt(c, "Phone locked. Tap to let go.", cx, cy + R * .32, 12, "rgba(0,0,0,.7)");
        } else {
          // padlock
          c.lineWidth = 3; c.strokeStyle = ink(.9);
          c.beginPath(); c.arc(cx, cy - R * .12 - hold * 6, R * .2, Math.PI, 0); c.stroke();
          c.fillStyle = ink(.9); c.fillRect(cx - R * .3, cy - R * .12, R * .6, R * .45);
          txt(c, hold ? "Keep holding" : "25 minutes of focus", cx, cy + R + 22, 13, ink(.6));
        }
      }
    };
  },
  invoice(a) {
    const items = a.id === "kvitra" ? [["Svetainės dizainas", 450], ["Logotipas", 180], ["Konsultacija, 2 val.", 90], ["Spauda", 35]] : [["Website design", 450], ["Logo", 180], ["Consulting, 2 h", 90], ["Printing", 35]];
    const added = new Set([0]); let flash = -1, ft = 0, shown = 0;
    const L = a.id === "kvitra" ? ["Sąskaita faktūra", "PVM 21%", "Iš viso"] : ["Invoice", "VAT 21%", "Total"];
    return {
      down(x, y) { const { h } = ctx(); items.forEach((it, i) => { const yy = h * .28 + i * 30; if (Math.abs(y - yy) < 14) { added.has(i) ? added.delete(i) : added.add(i); flash = i; ft = performance.now(); } }); },
      draw() {
        const { c, w, h } = clear(), x0 = w * .14, x1 = w * .86;
        c.fillStyle = ink(.96); c.beginPath(); c.roundRect(x0 - 16, 14, x1 - x0 + 32, h - 28, 6); c.fill();
        txt(c, L[0], x0, 38, 17, "#000", 700, "left"); txt(c, "#0042", x1, 38, 12, "rgba(0,0,0,.45)", 500, "right");
        let sub = 0;
        items.forEach(([n, p], i) => {
          const y = h * .28 + i * 30, on = added.has(i), f = i === flash ? Math.max(0, 1 - (performance.now() - ft) / 500) : 0;
          if (f) { c.fillStyle = col(a, 70, f * .5); c.fillRect(x0 - 8, y - 13, x1 - x0 + 16, 26); }
          txt(c, (on ? "" : "+ ") + n, x0, y, 13, on ? "#000" : "rgba(0,0,0,.35)", on ? 500 : 400, "left");
          txt(c, on ? `€${p.toFixed(2)}` : "", x1, y, 13, "#000", 500, "right");
          if (on) sub += p;
        });
        const total = sub * 1.21; shown += (total - shown) * .15;
        const yt = h * .28 + items.length * 30 + 12;
        c.fillStyle = "rgba(0,0,0,.15)"; c.fillRect(x0, yt, x1 - x0, 1);
        txt(c, L[1], x0, yt + 20, 12, "rgba(0,0,0,.55)", 400, "left"); txt(c, `€${(sub * .21).toFixed(2)}`, x1, yt + 20, 12, "rgba(0,0,0,.55)", 400, "right");
        txt(c, L[2], x0, yt + 48, 16, "#000", 700, "left"); txt(c, `€${shown.toFixed(2)}`, x1, yt + 48, 20, col(a, 32), 750, "right");
      }
    };
  },
  qr(a) {
    let s = "mlabs.lt", cells = [], target = [];
    const N = 25;
    function hash(str) { let x = 2166136261; for (const ch of str) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }
    function build() {
      const r = hash(s || " "); target = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fin = (fx, fy) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7;
        let on;
        const f = [[0, 0], [N - 7, 0], [0, N - 7]].find(([fx, fy]) => fin(fx, fy));
        if (f) { const dx = x - f[0], dy = y - f[1]; on = dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5); }
        else if ([[7, 0], [N - 8, 0], [7, N - 8]].some(() => false)) on = false;
        else on = r() > .52;
        target.push(on ? 1 : 0);
      }
      if (!cells.length) cells = target.slice();
    }
    build();
    return {
      text(v) { s = v; build(); },
      draw() {
        const { c, w, h } = clear(), size = Math.min(w * .6, h * .52), cs = size / N, x0 = (w - size) / 2, y0 = h * .44 - size / 2;
        c.fillStyle = ink(1); c.beginPath(); c.roundRect(x0 - cs * 2, y0 - cs * 2, size + cs * 4, size + cs * 4, 8); c.fill();
        for (let i = 0; i < cells.length; i++) {
          cells[i] += (target[i] - cells[i]) * .18;
          const v = cells[i]; if (v < .03) continue;
          const x = x0 + (i % N) * cs, y = y0 + Math.floor(i / N) * cs, k = cs * v;
          c.fillStyle = "#000"; c.fillRect(x + (cs - k) / 2, y + (cs - k) / 2, k, k);
        }
      }
    };
  },
  metronome(a) {
    let bpm = 96, taps = [], start = performance.now() / 1000, lastBeat = -1;
    return {
      down() {
        const now = performance.now() / 1000; taps = taps.filter(x => now - x < 3); taps.push(now);
        if (taps.length > 1) { const d = (taps.at(-1) - taps[0]) / (taps.length - 1); bpm = Math.round(Math.min(240, Math.max(30, 60 / d))); start = now; lastBeat = -1; }
      },
      stop() {},
      draw(t) {
        const { c, w, h } = clear(), cx = w / 2, base = h * .86, L = h * .62;
        const beatT = (t - start) * bpm / 60, beat = Math.floor(beatT);
        if (beat !== lastBeat && beatT >= 0) { lastBeat = beat; if (taps.length) click(beat % 4 === 0); }
        const ang = Math.sin(beatT * Math.PI) * .5;
        c.strokeStyle = ink(.12); c.lineWidth = 1; c.beginPath(); c.moveTo(cx - L * .55, base); c.lineTo(cx, base - L - 10); c.lineTo(cx + L * .55, base); c.closePath(); c.stroke();
        c.save(); c.translate(cx, base); c.rotate(ang);
        c.strokeStyle = col(a, 66); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke();
        c.fillStyle = col(a, 66); c.fillRect(-10, -L * .62, 20, 14); c.restore();
        const ph = beatT - beat;
        for (let i = 0; i < 4; i++) { c.fillStyle = i === ((beat % 4) + 4) % 4 ? col(a, 66, 1 - ph * .6) : ink(.18); c.beginPath(); c.arc(cx - 36 + i * 24, 26, i === 0 ? 6 : 4.5, 0, 7); c.fill(); }
        txt(c, String(bpm), w * .85, h * .45, 40, ink(1), 720); txt(c, "bpm", w * .85, h * .45 + 28, 12, ink(.5));
        if (!taps.length) txt(c, "Sound starts on your first tap", w * .15, h * .45, 11, ink(.4), 400);
      }
    };
  },
  stars(a) {
    const { w, h } = ctx(); const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const st = Array.from({ length: 220 }, () => ({ x: r() * w, y: r() * h, m: r() ** 3, tw: r() * 6 }));
    const names = ["Vega", "Deneb", "Altair", "Capella", "Polaris", "Arcturus", "Sirius", "Rigel"];
    st.slice(0, 8).forEach((s, i) => { s.m = 1; s.name = names[i]; });
    return {
      draw(t) {
        const { c, w, h } = clear();
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, col(a, 6)); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        const near = P.x >= 0 ? st.filter(s => Math.hypot(s.x - P.x, s.y - P.y) < 110 && s.m > .15).slice(0, 6) : [];
        c.strokeStyle = col(a, 72, .5); c.lineWidth = 1;
        for (let i = 1; i < near.length; i++) { c.beginPath(); c.moveTo(near[i - 1].x, near[i - 1].y); c.lineTo(near[i].x, near[i].y); c.stroke(); }
        for (const s of st) {
          const tw = .6 + .4 * Math.sin(t * 2 + s.tw);
          c.fillStyle = ink((.25 + s.m * .75) * tw); c.beginPath(); c.arc(s.x, s.y, .5 + s.m * 1.6, 0, 7); c.fill();
          if (s.name && P.x >= 0 && Math.hypot(s.x - P.x, s.y - P.y) < 110) txt(c, s.name, s.x + 8, s.y - 8, 11, col(a, 80), 500, "left");
        }
        if (P.x >= 0) { c.strokeStyle = ink(.25); c.beginPath(); c.arc(P.x, P.y, 110, 0, 7); c.stroke(); }
        txt(c, "Tonight: good, 7 of 10", w - 16, h - 18, 12, col(a, 80), 500, "right");
      }
    };
  },
  wind(a) {
    const { w, h } = ctx();
    const ps = Array.from({ length: 260 }, () => ({ x: Math.random() * w, y: Math.random() * h, a: 0 }));
    let gust = 0;
    return {
      draw(t) {
        const { c, w, h } = ctx();
        c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(0, 0, w, h);
        gust = gust * .97 + Math.hypot(P.vx, P.vy) * .08; P.vx *= .9; P.vy *= .9;
        const speed = 2 + gust * 6;
        for (const p of ps) {
          const ang = Math.sin(p.y * .012 + t * .6) * .4 + Math.cos(p.x * .008 - t * .3) * .3;
          let dx = Math.cos(ang) * speed, dy = Math.sin(ang) * speed;
          if (P.x >= 0) { const d = Math.hypot(p.x - P.x, p.y - P.y); if (d < 90) { dx += P.vx * 8 * (1 - d / 90); dy += P.vy * 8 * (1 - d / 90); } }
          c.strokeStyle = col(a, 70, .55); c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x, p.y); p.x += dx; p.y += dy; c.lineTo(p.x, p.y); c.stroke();
          if (p.x > w || p.x < 0 || p.y < 0 || p.y > h) { p.x = Math.random() < .8 ? 0 : Math.random() * w; p.y = Math.random() * h; }
        }
        const ms = (4 + gust * 9).toFixed(1), ok = ms < 9;
        c.fillStyle = "rgba(0,0,0,.7)"; c.fillRect(w - 180, h - 52, 170, 42);
        txt(c, `${ms} m/s at 120 m`, w - 20, h - 40, 12, ink(.7), 400, "right");
        txt(c, ok ? "Good to fly" : "Too windy", w - 20, h - 22, 15, ok ? col(a, 75) : "hsl(10,80%,65%)", 700, "right");
      }
    };
  },
  scan(a) {
    let sy = 0, done = false, dragging = false;
    return {
      down(x, y) { dragging = true; done = false; sy = y; }, up() { dragging = false; if (sy > ctx().h * .85) done = true; },
      move(x, y) { if (dragging) sy = Math.max(sy, y); },
      draw(t) {
        const { c, w, h } = clear(), pw = w * .46, x0 = (w - pw) / 2, y0 = h * .08, ph = h * .84;
        if (!dragging && !done && !P.down) sy = (Math.sin(t * .8) * .5 + .5) * h * .3;
        // the page, tilted until scanned
        c.save();
        const k = Math.min(1, sy / (h * .85));
        c.translate(w / 2, h / 2); c.rotate((1 - k) * -.08); c.translate(-w / 2, -h / 2);
        c.fillStyle = done ? ink(1) : `rgba(${200 + 44 * k},${196 + 48 * k},${186 + 55 * k},1)`; c.fillRect(x0, y0, pw, ph);
        c.fillStyle = "rgba(0,0,0,.6)";
        for (let i = 0; i < 14; i++) { const lw = pw * (.5 + ((i * 37) % 40) / 100); c.fillRect(x0 + 16, y0 + 26 + i * (ph - 50) / 14, Math.min(lw, pw - 32), 3); }
        c.restore();
        if (!done) { c.fillStyle = col(a, 65, .25); c.fillRect(x0 - 10, 0, pw + 20, sy); c.fillStyle = col(a, 70); c.fillRect(x0 - 14, sy - 1, pw + 28, 2); }
        else txt(c, "Saved as PDF. No watermark.", w / 2, h - 12, 12, col(a, 75));
      }
    };
  },
  balance(a) {
    const L = [], R = []; let ang = 0;
    return {
      down(x) { (x < ctx().w / 2 ? L : R).push({ y: -20, v: 0 }); if (L.length + R.length > 24) { L.length = Math.min(L.length, 12); R.length = Math.min(R.length, 12); } },
      draw() {
        const { c, w, h } = clear(), cx = w / 2, py = h * .45, arm = w * .32;
        const target = Math.max(-.35, Math.min(.35, (R.length - L.length) * .06)); ang += (target - ang) * .08;
        c.strokeStyle = ink(.5); c.lineWidth = 2; c.beginPath(); c.moveTo(cx, py); c.lineTo(cx, h * .9); c.stroke();
        c.save(); c.translate(cx, py); c.rotate(ang); c.strokeStyle = col(a, 66); c.lineWidth = 4; c.beginPath(); c.moveTo(-arm, 0); c.lineTo(arm, 0); c.stroke(); c.restore();
        [[L, -1], [R, 1]].forEach(([pile, s]) => {
          const px = cx + Math.cos(ang) * arm * s, pyy = py + Math.sin(ang) * arm * s;
          c.strokeStyle = ink(.5); c.lineWidth = 1; c.beginPath(); c.moveTo(px, pyy); c.lineTo(px, pyy + 40); c.stroke();
          c.fillStyle = ink(.12); c.fillRect(px - 40, pyy + 40, 80, 4);
          pile.forEach((coin, i) => { const ty = pyy + 34 - i * 6; coin.v += .6; coin.y = Math.min(ty, coin.y + coin.v); c.fillStyle = col(a, 50 + (i % 2) * 15); c.beginPath(); c.ellipse(px, coin.y, 18, 4, 0, 0, 7); c.fill(); });
        });
        txt(c, L.length === R.length ? "Balanced" : (L.length > R.length ? "Debit heavy" : "Credit heavy"), cx, h * .95, 13, ink(.6));
        txt(c, "Debit", cx - arm, py - 30, 12, ink(.5)); txt(c, "Credit", cx + arm, py - 30, 12, ink(.5));
      }
    };
  }
};
})();
