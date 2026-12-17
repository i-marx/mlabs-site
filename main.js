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
// golden-angle dot field around the dot (Fibonacci phyllotaxis), drawn once, slowly turning
let FIELD = null;
function makeField() {
  const R = Math.min(1600, Math.hypot(innerWidth, innerHeight) * .85), step = Math.max(9, Math.min(15, innerWidth / 90));
  const cv = document.createElement("canvas"); cv.width = cv.height = Math.ceil(R * 2 * DPR);
  const x = cv.getContext("2d"); x.scale(DPR, DPR);
  const ga = Math.PI * (3 - Math.sqrt(5)), N = Math.floor((R / step) ** 2), cols = ["255,214,160", "255,170,200", "250,236,220", "255,255,255"];
  for (let n = 4; n < N; n++) {
    const r = step * Math.sqrt(n), t = r / R, a = .8 * (1 - t) ** 1.8; if (a < .01) continue;
    x.fillStyle = `rgba(${n % 3 ? cols[n % 4] : cols[3]},${a})`;
    x.beginPath(); x.arc(R + r * Math.cos(n * ga), R + r * Math.sin(n * ga), 1.6 - .7 * t, 0, 7); x.fill();
  }
  FIELD = { cv, R };
}
makeField();
function dotPos() {
  const a = dot.getBoundingClientRect(), b = rc.getBoundingClientRect();
  return { x: a.left - b.left + a.width * .5, y: a.top - b.top + a.height * .78 };
}
function addSource(x, y, hue) { sources.push({ x, y, born: performance.now(), hue }); if (sources.length > 14) sources.shift(); }
hero.addEventListener("pointerdown", e => {
  if (e.target === dot) return;
  const b = rc.getBoundingClientRect();
  addSource(e.clientX - b.left, e.clientY - b.top + scrollY, APPS[Math.floor(Math.random() * APPS.length)].hue);
  $("#hint").classList.add("gone");
});
addEventListener("resize", () => { H = fit(rc); makeField(); });
// the rings now cover the whole page, so they keep running while you scroll

// Beats: every ring that leaves the dot. pattern = gaps in seconds, looped. v = ring speed px/s.
const TONARO = 318;
let pattern = [1.618], /* idle pulse = golden ratio seconds */ pi = 0, speed = reduce ? 15 : 22, beats = [], loudUntil = 0, taps = [];
let nextBeat = performance.now();
(() => { // fill the screen with the resting rings at load
  const back = Math.hypot(innerWidth, document.documentElement.scrollHeight) / speed * 1000;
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
  // (one draw loop runs all the time, see the end of drawHero)
}
dot.addEventListener("pointerdown", onDot);
dot.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") onDot(e); });

function drawHero(now) {
  const { c, w, h } = H; c.clearRect(0, 0, w, h);
  const d = dotPos(), maxR = Math.hypot(Math.max(w - d.x, d.x), document.documentElement.scrollHeight - scrollY - d.y);
  const near = Math.max(0, -d.y), far = Math.hypot(Math.max(w - d.x, d.x), h - d.y);
  if (FIELD && d.y > -FIELD.R) { c.save(); c.translate(d.x, d.y); c.rotate(now / 1000 * (reduce ? 0 : .012)); c.drawImage(FIELD.cv, -FIELD.R, -FIELD.R, FIELD.R * 2, FIELD.R * 2); c.restore(); }
  // keep the rhythm going: audible for 15 s after the last tap, silent rings forever after
  let guard = 0;
  while (nextBeat <= now && guard++ < 64) {
    const loud = nextBeat < loudUntil, accent = pattern.length > 1 && pi % pattern.length === 0;
    beat(nextBeat, loud && now - nextBeat < 120, accent);
    nextBeat += pattern[pi % pattern.length] * 1000; pi++;
  }
  beats = beats.filter(b => (now - b.t) / 1000 * b.v < maxR);
  for (const b of beats) {
    const r = (now - b.t) / 1000 * b.v; if (r < 0 || r < near || r > far) continue;
    const fade = Math.max(.45, 1 - r / maxR);
    if (b.loud) {
      c.lineWidth = b.accent ? 2.5 : 1.8;
      c.strokeStyle = b.accent ? `hsla(${TONARO},80%,68%,${.85 * fade})` : `rgba(250,232,210,${.7 * fade})`;
    } else {
      c.lineWidth = 1;
      c.strokeStyle = b.accent ? `hsla(${TONARO},70%,66%,${.3 * fade})` : `rgba(250,232,210,${.26 * fade})`;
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
      c.beginPath(); c.arc(s.x, s.y - scrollY, r, 0, 7); c.stroke();
    }
  }
  requestAnimationFrame(drawHero);  // the rings are the page's heartbeat: they keep moving even with reduced motion on, just slower
}
requestAnimationFrame(drawHero);


// privacy links in the footer
{
  const pl = document.querySelector("#privacy-links");
  ["terra","m-dot","m-dash","tremo","vocra","zenataro","qodra","tonaro","siderel","aerivo","docra","billeva","kithe","glider","kovra"].forEach(id => {
    const a = APPS.find(x => x.id === id), li = document.createElement("li");
    li.innerHTML = `<a href="${id}/privacy/">${a ? a.name : id[0].toUpperCase() + id.slice(1)}</a>`; pl.append(li);
  });
}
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
})();

// studio numbers, counted from the app list so they never go stale
{
  const dl = document.querySelector("#about-nums");
  if (dl) {
    const L = window.MLABS_APPS, apps = L.filter(a => !a.web && !a.mystery), sites = L.filter(a => a.web);
    const n = [[apps.length, "apps made"], [apps.filter(a => a.status === "live").length, "on Google Play now"],
      [apps.filter(a => a.status === "test").length, "in closed testing"], [sites.length, "websites"], [15, "languages in most apps"], [0, "ads, anywhere"]];
    dl.innerHTML = n.map(([v, l]) => `<div><dt>${v}</dt><dd>${l}</dd></div>`).join("");
  }
}
