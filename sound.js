// m.labs sound: everything is synthesised live in the browser, no audio files.
// Starts on the visitor's first tap or click (browsers allow nothing before), can be muted from the glass button.
(() => {
"use strict";
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
let ctx = null, master, verb, dry, pad = null, wind = null, muted = store.get("mlabs-sound") === "off", started = false;
const PENTA = [0, 2, 4, 7, 9];
const hz = n => 432 * Math.pow(2, (n - 69) / 12); /* whole site tuned to A = 432 Hz */

function impulse(sec, decay) {
  const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
  return b;
}
function boot() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : .9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  verb = ctx.createConvolver(); verb.buffer = impulse(3.2, 2.6);
  const vg = ctx.createGain(); vg.gain.value = .55; verb.connect(vg); vg.connect(master);
  dry = ctx.createGain(); dry.gain.value = 1; dry.connect(master);
  return true;
}
const out = (wet = .5) => { const g = ctx.createGain(), w = ctx.createGain(); w.gain.value = wet; g.connect(dry); g.connect(w); w.connect(verb); return g; };
function env(g, t, a, peak, rel) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + rel); }

/* ---------- the voices ---------- */
// glass bell: two detuned sines plus a bright partial, long tail
function bell(note, vol = .12, wet = .6) {
  const t = ctx.currentTime, o = out(wet);
  [[1, 1], [2.76, .35], [5.4, .12]].forEach(([m, v]) => {
    const s = ctx.createOscillator(), g = ctx.createGain();
    s.type = "sine"; s.frequency.value = hz(note) * m; s.detune.value = (Math.random() - .5) * 8;
    env(g, t, .004, vol * v, m > 2 ? .6 : 2.4); s.connect(g); g.connect(o); s.start(t); s.stop(t + 3);
  });
}
function tick(note = 96, vol = .035) {
  const t = ctx.currentTime, s = ctx.createOscillator(), g = ctx.createGain(), o = out(.25);
  s.type = "triangle"; s.frequency.value = hz(note); env(g, t, .002, vol, .05); s.connect(g); g.connect(o); s.start(t); s.stop(t + .1);
}
function noise(sec) { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ctx.createBufferSource(); n.buffer = b; return n; }
function whoosh(up = true, vol = .12) {
  const t = ctx.currentTime, n = noise(1.2), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = out(.5);
  f.type = "bandpass"; f.Q.value = 1.4;
  f.frequency.setValueAtTime(up ? 300 : 3000, t); f.frequency.exponentialRampToValueAtTime(up ? 3200 : 260, t + .55);
  env(g, t, .18, vol, .5); n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(t + 1.2);
}
function sparkle(n = 7) {
  const base = 84 + (hueNote() % 12);
  for (let i = 0; i < n; i++) setTimeout(() => ctx && bell(base + PENTA[(Math.random() * 5) | 0] + 12 * ((Math.random() * 2) | 0), .03, .8), i * 45 + Math.random() * 30);
}
function thud() {
  const t = ctx.currentTime, s = ctx.createOscillator(), g = ctx.createGain(), o = out(.4);
  s.type = "sine"; s.frequency.setValueAtTime(120, t); s.frequency.exponentialRampToValueAtTime(42, t + .35);
  env(g, t, .005, .35, .6); s.connect(g); g.connect(o); s.start(t); s.stop(t + 1);
}
function hum(sec = 1.4) {
  const t = ctx.currentTime, s = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = out(.3);
  s.type = "sawtooth"; s.frequency.value = 55; f.type = "lowpass"; f.frequency.value = 500;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .08); g.gain.setValueAtTime(.05, t + sec - .3); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
  s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + sec + .1);
}
function crtOff() {
  const t = ctx.currentTime, o = out(.3);
  const s = ctx.createOscillator(), g = ctx.createGain(); s.type = "sine"; s.frequency.setValueAtTime(15700, t); s.frequency.exponentialRampToValueAtTime(400, t + 1);
  env(g, t, .01, .03, 1); s.connect(g); g.connect(o); s.start(t); s.stop(t + 1.1);
  const n = noise(.3), f = ctx.createBiquadFilter(), gn = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 900;
  env(gn, t + .35, .005, .18, .25); n.connect(f); f.connect(gn); gn.connect(o); n.start(t + .35);
  thud();
}
function crtOnS() {
  const t = ctx.currentTime, o = out(.3), n = noise(.5), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = "highpass"; f.frequency.value = 2000; env(g, t, .01, .08, .4); n.connect(f); f.connect(g); g.connect(o); n.start(t);
  const s = ctx.createOscillator(), sg = ctx.createGain(); s.type = "sine"; s.frequency.value = 15600; env(sg, t, .2, .012, 1.2); s.connect(sg); sg.connect(o); s.start(t); s.stop(t + 1.5);
}
function rattle() {
  const t = ctx.currentTime, s = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = out(.15);
  s.type = "sawtooth"; s.frequency.value = 160; f.type = "lowpass"; f.frequency.value = 650; env(g, t, .01, .09, .13);
  s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + .2);
}
function buzzLow() {
  const t = ctx.currentTime, s = ctx.createOscillator(), g = ctx.createGain(), o = out(.2);
  s.type = "square"; s.frequency.value = 110; env(g, t, .005, .07, .28); s.connect(g); g.connect(o); s.start(t); s.stop(t + .35);
  const s2 = ctx.createOscillator(), g2 = ctx.createGain(); s2.type = "square"; s2.frequency.value = 104; env(g2, t + .12, .005, .06, .25); s2.connect(g2); g2.connect(o); s2.start(t + .12); s2.stop(t + .45);
}
function glitchS() {
  const t = ctx.currentTime, o = out(.2);
  for (let i = 0; i < 6; i++) {
    const at = t + i * (.03 + Math.random() * .06), n = noise(.08), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 300 + Math.random() * 5000; f.Q.value = 8;
    env(g, at, .002, .12 + Math.random() * .1, .05); n.connect(f); f.connect(g); g.connect(o); n.start(at);
    if (i % 2) { const s = ctx.createOscillator(), sg = ctx.createGain(); s.type = "square"; s.frequency.value = 80 + Math.random() * 1500; env(sg, at, .002, .025, .05); s.connect(sg); sg.connect(o); s.start(at); s.stop(at + .08); }
  }
}
function chord(root, vol = .06) { [0, 4, 7, 11, 14].forEach((iv, i) => setTimeout(() => ctx && bell(root + iv, vol, .75), i * 70)); }

/* ---------- ambient pad: a slow chord in the key of the colour you are looking at ---------- */
function hueNote() { const h = window.MLABS_FX && window.MLABS_FX.hue ? window.MLABS_FX.hue() : 230; return Math.round(h / 30) % 12; }
function startPad() {
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700; f.Q.value = .6;
  const g = ctx.createGain(); g.gain.value = .0001; g.gain.exponentialRampToValueAtTime(.05, ctx.currentTime + 4);
  const o = out(.8); f.connect(g); g.connect(o);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  const oscs = [0, 7, 12, 16, 19].map((iv, i) => {
    const s = ctx.createOscillator(), sg = ctx.createGain();
    s.type = i < 2 ? "sawtooth" : "triangle"; s.detune.value = (i % 2 ? 6 : -6);
    sg.gain.value = [.5, .3, .25, .18, .12][i]; s.connect(sg); sg.connect(f); s.start();
    return { s, iv };
  });
  pad = { f, g, oscs, key: -1 };
  retune(true);
}
function retune(now) {
  if (!pad) return;
  const k = hueNote(); if (k === pad.key) return; pad.key = k;
  const root = 36 + k, t = ctx.currentTime;
  pad.oscs.forEach(({ s, iv }) => s.frequency.setTargetAtTime(hz(root + iv), t, now ? .01 : 1.6));
}
// air: filtered noise that grows with scroll speed
function startWind() {
  const n = noise(4); n.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = .7;
  const g = ctx.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(out(.4)); n.start();
  wind = { f, g, v: 0 };
}
let lastY = scrollY, lastT = performance.now();
addEventListener("scroll", () => {
  if (!wind) return;
  const now = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(8, now - lastT); lastY = scrollY; lastT = now;
  wind.v = Math.min(1, Math.max(wind.v, v / 4));
}, { passive: true });
(function air() {
  if (ctx && wind) {
    wind.v *= .92; const t = ctx.currentTime;
    wind.g.gain.setTargetAtTime(wind.v * .09, t, .08); wind.f.frequency.setTargetAtTime(500 + wind.v * 2600, t, .1);
    if (pad) { retune(); pad.f.frequency.setTargetAtTime(500 + (window.innerWidth ? (lastPX / innerWidth) * 1400 : 0), t, .4); }
  }
  requestAnimationFrame(air);
})();
let lastPX = 300; addEventListener("pointermove", e => { lastPX = e.clientX; }, { passive: true });

/* ---------- the switch ---------- */
const btn = document.createElement("button");
btn.type = "button"; btn.className = "fx-sound glass";
btn.innerHTML = `<span class="fx-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="fx-sl"></span>`;
document.body.append(btn);
const label = () => { btn.classList.toggle("mute", muted); btn.querySelector(".fx-sl").textContent = muted ? "Sound off" : "Sound on"; btn.setAttribute("aria-pressed", String(!muted)); };
label();
btn.addEventListener("click", e => {
  e.stopPropagation(); muted = !muted; store.set("mlabs-sound", muted ? "off" : "on"); label();
  if (!muted) { start(); bell(72 + hueNote(), .08); }
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : .9, ctx.currentTime, .15);
});
function start() {
  if (muted || !boot()) return;
  if (ctx.state === "suspended") ctx.resume();
  if (!started) { started = true; startPad(); startWind(); }
}
["pointerdown", "keydown"].forEach(t => addEventListener(t, start, { capture: true, passive: true }));

/* ---------- what makes a sound ---------- */
const live = () => ctx && !muted && ctx.state === "running";
const API = {
  play(name, o = {}) {
    if (!live()) return;
    ({
      ripple: () => bell(60 + 12 * (o.oct || 1) + hueNote() % 5 + PENTA[Math.min(4, (o.x * 5) | 0)], .1),
      burst: () => sparkle(8),
      hover: () => tick(84 + PENTA[(o.i || 0) % 5] + 12 * ((o.i || 0) % 2), .03),
      open: () => { whoosh(true); setTimeout(() => ctx && chord(60 + hueNote(), .04), 160); },
      close: () => whoosh(false, .08),
      nav: () => tick(91, .03),
      count: () => tick(100, .012),
      torch: () => { tick(70, .12); hum(1.5); },
      lock: () => { thud(); },
      second: () => tick(o.last ? 84 : 79, .05),
      unlock: () => chord(64 + hueNote(), .06),
      aurora: () => sparkle(14),
      crt: () => { crtOff(); },
      crtOn: () => { crtOnS(); },
      flip: () => whoosh(true, .07),
      shake: () => { [0, .15, .3, .45].forEach(d => setTimeout(() => ctx && rattle(), d * 1000)); },
      deny: () => { buzzLow(); },
      glitch: () => glitchS()
    }[name] || (() => {}))();
  }
};
window.MLABS_SND = API;
document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume(); });

// hero taps ring a bell pitched by where you tapped
const hero = document.querySelector(".hero");
hero && hero.addEventListener("pointerdown", e => {
  if (e.target.closest(".logo-dot")) return;
  setTimeout(() => API.play("ripple", { x: e.clientX / innerWidth, oct: e.clientY < innerHeight / 2 ? 2 : 1 }), 0);
  setTimeout(() => API.play("burst"), 60);
});
// a soft tick as the pointer reaches each portal, open and close sweeps
let lastP = null;
document.addEventListener("pointerover", e => {
  const p = e.target.closest && e.target.closest(".portal, .fx-bar a, .rule");
  if (!p || p === lastP) return; lastP = p;
  if (p.classList.contains("portal")) API.play("hover", { i: [...p.parentNode.children].indexOf(p) });
  else API.play("nav");
});
const modal = document.querySelector("#modal");
if (modal) new MutationObserver(() => API.play(modal.hidden ? "close" : "open")).observe(modal, { attributes: true, attributeFilter: ["hidden"] });
document.addEventListener("click", e => { if (e.target.closest("#m-prev,#m-next")) setTimeout(() => API.play("open"), 0); });
})();
