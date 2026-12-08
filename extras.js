// Show-off acts layered on top of each app's preview: things a real phone does that a screen recording can't.
// MLABS_ACTS[id]({ scr, ctl, frame, device, demo }) runs after the recording or sim is mounted.
(() => {
"use strict";
const SND = (n, o) => window.MLABS_SND && window.MLABS_SND.play(n, o), S = SND;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const ACTS = {};
const modalOpen = () => !document.getElementById("modal").hidden;
const inView = (node, min = .55) => { const r = node.getBoundingClientRect(); const vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); return r.height && vis / r.height >= min; };
const cleanup = (ctl, fn) => { const prev = ctl.onStop; ctl.onStop = () => { prev && prev(); fn(); }; };
const REC = window.MLABS_REC && window.MLABS_REC.RECS;

/* ---------- m-: no app opens; the old screen switches off and on like a CRT ---------- */
if (REC && REC["m-dash"]) {
  REC["m-dash"].spots = REC["m-dash"].spots.filter(s => !/kithe/i.test(s.label));
  REC["m-dash"].tryText = "This is the real launcher. Tap the screen to switch it off and on, or tap search.";
  REC["m-dash"].every = 9000;
}
ACTS["m-dash"] = ({ scr, ctl, frame, demo }) => {
  const S = demo ? () => {} : SND;
  scr.classList.add("crt");
  const line = el("i", "crt-line"); frame.append(line);
  let busy = false;
  const flick = () => {
    if (busy) return; busy = true; S("crt");
    scr.classList.remove("crt-on"); scr.classList.add("crt-off"); line.className = "crt-line go";
    ctl.t(() => { scr.classList.remove("crt-off"); scr.classList.add("crt-on"); line.className = "crt-line back"; S("crtOn"); }, 1300);
    ctl.t(() => { scr.classList.remove("crt-on"); line.className = "crt-line"; busy = false; }, 2300);
  };
  if (demo) ctl.iv(() => { if (!ctl.paused) flick(); }, 7600);
  else scr.addEventListener("click", e => { if (!e.target.closest(".rec-spot")) flick(); });
  cleanup(ctl, () => line.remove());
};

/* ---------- Tremo: the phone turns around, shakes, and its flashlight lights up the page ---------- */
ACTS.tremo = ({ ctl, device, demo }) => {
  if (reduce) return;
  const back = el("span", "dev-back", `<i class="cam"><b></b><b></b><b></b></i><i class="led"></i><em>tremo</em>`);
  device.append(back); device.classList.add("has-back");
  let running = false;
  const show = () => {
    if (running || ctl.paused) return;
    if (demo && (modalOpen() || !inView(device))) return;
    running = true;
    device.classList.add("tr-turn"); S("flip");
    ctl.t(() => { device.classList.add("tr-shake"); S("shake"); navigator.vibrate && navigator.vibrate([60, 60, 60, 60, 60]); }, 900);
    ctl.t(() => { device.classList.add("tr-lit"); light(true); }, 1900);
    ctl.t(() => { device.classList.replace("tr-lit", "tr-ret"); light(false); S("flip"); }, 6200);
    ctl.t(() => { device.classList.remove("tr-shake", "tr-turn", "tr-ret"); }, 6950);
    ctl.t(() => { running = false; }, 7800);
  };
  let pool = null;
  function light(on) {
    if (on) {
      S("torch");
      const r = back.getBoundingClientRect(), x = r.left + r.width * .3, y = r.top + r.height * .12;
      pool = el("div", "torch-pool");
      // the light rides with the phone: follow its flash every frame while it is on
      const p0 = pool, follow = () => { if (pool !== p0) return; const q = back.getBoundingClientRect(); p0.style.left = (q.left + q.width * .58) + "px"; p0.style.top = (q.top + q.height * .07) + "px"; requestAnimationFrame(follow); };
      follow();
      document.body.append(pool); requestAnimationFrame(() => pool && pool.classList.add("on"));
      document.querySelectorAll(".portal .device, #m-device").forEach(d => {
        if (d === device) return;
        const q = d.getBoundingClientRect(), dist = Math.hypot(q.left + q.width / 2 - x, q.top + q.height / 2 - y);
        const k = Math.max(0, 1 - dist / (Math.max(innerWidth, innerHeight) * 1.3));
        d.style.setProperty("--lit", (1 + k * 1.5).toFixed(2)); d.classList.add("torch-lit");
      });
    } else {
      const p = pool; pool = null;
      if (p) { p.classList.remove("on"); setTimeout(() => p.remove(), 900); }
      document.querySelectorAll(".torch-lit").forEach(d => { d.classList.remove("torch-lit"); });
    }
  }
  if (demo) { ctl.t(show, 2500); ctl.iv(show, 16000); }
  else { ctl.t(show, 900); device.addEventListener("dblclick", show); }
  cleanup(ctl, () => { light(false); back.remove(); device.classList.remove("has-back", "tr-turn", "tr-shake", "tr-lit", "tr-ret"); });
};

/* ---------- Vocra: the phone lies back under a glass, the glass shows the words the right way round ---------- */
ACTS.vocra = ({ scr, ctl, device, demo }) => {
  const S = demo ? () => {} : SND;
  if (reduce) return;
  const glass = el("span", "vc-glass", `<span class="vc-glass-in"><p></p></span>`);
  device.append(glass);
  const out = glass.querySelector("p");
  const sync = () => {
    const src = scr.querySelector(".vc-text"); if (!src) return;
    const said = [...src.children].filter(s => s.classList.contains("said"));
    const all = [...src.children], idx = said.length;
    out.innerHTML = all.slice(Math.max(0, idx - 5), idx + 9).map((s, i) => `<span class="${i + Math.max(0, idx - 5) < idx ? "said" : ""}">${s.textContent}</span>`).join(" ");
  };
  ctl.iv(sync, 250);
  let on = false;
  const toggle = v => { on = v; device.classList.toggle("vc-prompter", v); if (v) S("flip"); };
  if (demo) ctl.script([[3000, () => toggle(true)], [6500, () => toggle(false)]], 1500);
  else { ctl.t(() => toggle(true), 1200); device.addEventListener("dblclick", () => toggle(!on)); }
  cleanup(ctl, () => { glass.remove(); device.classList.remove("vc-prompter"); });
};

/* ---------- Zenataro: start focus and there is no way out ---------- */
ACTS.zenataro = ({ scr, ctl, demo }) => {
  const S = demo ? () => {} : SND;
  const stage = scr.querySelector(".rec-stage") || scr;
  const go = el("button", "rec-spot zn-start"); go.type = "button"; go.setAttribute("aria-label", "Start focus");
  go.style.cssText = "left:5%;top:85%;width:90%;height:6.5%"; stage.append(go);
  const lock = el("div", "zl", `<div class="zl-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88"/><circle class="zl-arc" cx="100" cy="100" r="88"/></svg><b>30:00</b><small>focus</small></div>
    <p class="zl-msg">Phone locked</p><p class="zl-sub">Hard mode. No way out until the timer ends.</p><i class="zl-nope">No way out</i><i class="zl-home"></i>`);
  scr.append(lock);
  const b = lock.querySelector("b"), nope = lock.querySelector(".zl-nope");
  let left = 0, locked = false, held = [];
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const deny = () => {
    lock.classList.remove("deny"); void lock.offsetWidth; lock.classList.add("deny");
    nope.classList.remove("show"); void nope.offsetWidth; nope.classList.add("show");
    S("deny"); navigator.vibrate && navigator.vibrate(120);
  };
  // in the full view the page itself refuses to let you leave while it is locked
  const trap = e => {
    if (!locked) return;
    const t = e.target.closest && e.target.closest("#m-close,#m-prev,#m-next,.m-back,.fx-bar a");
    if (t || e.type === "keydown") { e.stopImmediatePropagation(); e.preventDefault(); deny(); if (t) { t.classList.remove("zl-shake"); void t.offsetWidth; t.classList.add("zl-shake"); } }
  };
  const start = () => {
    if (locked) return; locked = true; left = 1800; S("lock");
    lock.classList.add("on"); b.textContent = fmt(left);
    if (!demo) { document.addEventListener("click", trap, true); document.addEventListener("keydown", trap, true); document.documentElement.classList.add("zl-locked"); }
    const end = demo ? 9000 : 14000, t0 = performance.now();
    const step = () => {
      if (!locked) return;
      const k = Math.min(1, (performance.now() - t0) / end);
      left = Math.max(0, Math.round(1800 * (1 - k)));  // the demo runs the 30 minutes fast
      b.textContent = fmt(left); lock.style.setProperty("--k", k.toFixed(4));
      if (k >= 1) return release();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    if (demo) { ctl.t(() => ctl.tap(lock.querySelector(".zl-home"), deny), 2600); ctl.t(() => ctl.tap(lock.querySelector(".zl-msg"), deny), 4800); ctl.t(() => ctl.tap(lock.querySelector(".zl-home"), deny), 6600); }
  };
  const release = () => {
    if (!locked) return; locked = false; S("unlock");
    lock.classList.add("done"); lock.querySelector(".zl-msg").textContent = "Focus done";
    lock.querySelector(".zl-sub").textContent = "Your phone is yours again.";
    detach();
    ctl.t(() => { lock.classList.remove("on", "done"); lock.querySelector(".zl-msg").textContent = "Phone locked"; lock.querySelector(".zl-sub").textContent = "Hard mode. No way out until the timer ends."; }, 2200);
  };
  const detach = () => { document.removeEventListener("click", trap, true); document.removeEventListener("keydown", trap, true); document.documentElement.classList.remove("zl-locked"); };
  lock.addEventListener("click", e => { e.stopPropagation(); if (locked) deny(); });
  go.addEventListener("click", e => { e.stopPropagation(); if (!demo) start(); });
  if (demo) ctl.iv(() => { if (!locked && !ctl.paused) ctl.tap(go, start); }, 15000), ctl.t(() => ctl.tap(go, start), 4000);
  cleanup(ctl, () => { locked = false; detach(); });
};
if (REC && REC.zenataro) REC.zenataro.tryText = "This is the real app. Tap Start focus and try to get out. You can't.";

/* ---------- Element 19: the whole phone glitches ---------- */
ACTS.next = ({ frame, device, ctl, demo }) => {
  const S = demo ? () => {} : SND;
  const slices = el("span", "gl-slices");
  for (let i = 0; i < 7; i++) slices.append(el("i"));
  frame.append(slices); device.classList.add("gl");
  const burst = (strong) => {
    if (ctl.paused) return;
    device.classList.add(strong ? "gl-hard" : "gl-soft");
    if (strong) S("glitch");
    let n = 0; const max = strong ? 9 : 4;
    const jump = () => {
      [...slices.children].forEach(s => {
        const on = Math.random() < (strong ? .7 : .4);
        s.style.cssText = on ? `top:${Math.random() * 95}%;height:${2 + Math.random() * (strong ? 14 : 6)}%;--dx:${(Math.random() - .5) * (strong ? 60 : 24)}px;opacity:1` : "opacity:0";
      });
      device.style.setProperty("--gx", ((Math.random() - .5) * (strong ? 14 : 5)).toFixed(1) + "px");
      device.style.setProperty("--gy", ((Math.random() - .5) * (strong ? 8 : 3)).toFixed(1) + "px");
      device.style.setProperty("--gk", ((Math.random() - .5) * (strong ? 6 : 2)).toFixed(1) + "deg");
      if (++n < max) ctl.t(jump, 45 + Math.random() * 70);
      else { [...slices.children].forEach(s => s.style.opacity = 0); device.classList.remove("gl-hard", "gl-soft"); device.style.removeProperty("--gx"); device.style.removeProperty("--gy"); device.style.removeProperty("--gk"); }
    };
    jump();
  };
  const loop = () => { burst(Math.random() < (demo ? .5 : .65)); ctl.t(loop, (demo ? 1400 : 900) + Math.random() * 2200); };
  ctl.t(loop, 700);
  cleanup(ctl, () => { slices.remove(); device.classList.remove("gl", "gl-hard", "gl-soft"); });
};

window.MLABS_ACTS = ACTS;

/* ---------- every phone gets real thickness: stacked rim layers between the screen and its back ---------- */
function solidify(dev, i) {
  if (dev.classList.contains("solid")) return;
  const w = dev.getBoundingClientRect().width || 200, d = Math.max(6, Math.round(w * .045)), n = 9;
  const slab = document.createElement("span"); slab.className = "slab";
  for (let k = 1; k <= n; k++) { const l = document.createElement("i"); l.style.setProperty("--z", (d * k / n).toFixed(2)); slab.append(l); }
  dev.prepend(slab); dev.style.setProperty("--d", d);
  dev.style.setProperty("--swd", (-(i * 1.3) % 9).toFixed(1) + "s");
  dev.style.setProperty("--sw", (i % 2 ? 7 : -7) + "deg");
  dev.classList.add("solid");
}
const solidAll = () => document.querySelectorAll(".device").forEach(solidify);
addEventListener("load", () => setTimeout(solidAll, 50));
let srt; addEventListener("resize", () => { clearTimeout(srt); srt = setTimeout(() => document.querySelectorAll(".device.solid").forEach(d => { d.querySelector(".slab")?.remove(); d.classList.remove("solid"); solidify(d, 0); }), 300); });
})();
