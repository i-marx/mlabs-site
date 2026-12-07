// Siderel on the site: a sky you can play with. Drag to turn the sky, tap a bright star to fly into its system.
(() => {
"use strict";
const { SIMS, W, H } = window.MLABS_SIMS;
if (window.MLABS_REC) delete window.MLABS_REC.RECS.siderel;
const S = (n, o) => window.MLABS_SND && window.MLABS_SND.play(n, o);
const D = Math.PI / 180;
// bright stars: name, RA and Dec in degrees, magnitude, colour, distance in light years
const STARS = [
  ["Sirius", 101.3, -16.7, -1.46, "#cfe0ff", 8.6], ["Betelgeuse", 88.8, 7.4, .5, "#ffb27a", 550], ["Rigel", 78.6, -8.2, .13, "#b9ccff", 860],
  ["Bellatrix", 81.3, 6.3, 1.6, "#c8d6ff", 250], ["Saiph", 86.9, -9.7, 2.1, "#c3d2ff", 650], ["Alnitak", 85.2, -1.9, 1.8, "#c6d4ff", 1260],
  ["Alnilam", 84.1, -1.2, 1.7, "#c6d4ff", 2000], ["Mintaka", 83.0, -.3, 2.2, "#c6d4ff", 1200], ["Aldebaran", 69.0, 16.5, .85, "#ffbf86", 65],
  ["Capella", 79.2, 46.0, .08, "#fff1c8", 43], ["Polaris", 37.95, 89.26, 2.0, "#fff6dd", 433], ["Vega", 279.2, 38.8, .03, "#dfe8ff", 25],
  ["Deneb", 310.4, 45.3, 1.25, "#eef2ff", 2600], ["Altair", 297.7, 8.9, .77, "#f4f6ff", 16.7], ["Arcturus", 213.9, 19.2, -.05, "#ffc98f", 36.7],
  ["Dubhe", 165.9, 61.8, 1.8, "#ffd9a8", 123], ["Merak", 165.5, 56.4, 2.4, "#eef2ff", 79], ["Phecda", 178.5, 53.7, 2.4, "#eef2ff", 84],
  ["Megrez", 183.9, 57.0, 3.3, "#eef2ff", 81], ["Alioth", 193.5, 56.0, 1.8, "#eef2ff", 81], ["Mizar", 200.98, 54.9, 2.2, "#eef2ff", 83],
  ["Alkaid", 206.9, 49.3, 1.9, "#d9e4ff", 104], ["Schedar", 10.1, 56.5, 2.2, "#ffd3a0", 228], ["Caph", 2.3, 59.1, 2.3, "#fff4dc", 55],
  ["Navi", 14.2, 60.7, 2.4, "#cfdcff", 550], ["Ruchbah", 21.5, 60.2, 2.7, "#eef2ff", 99], ["Segin", 28.6, 63.7, 3.4, "#cfdcff", 440],
  ["Procyon", 114.8, 5.2, .34, "#fff8e6", 11.5], ["Pollux", 116.3, 28.0, 1.14, "#ffd29c", 34], ["Castor", 113.6, 31.9, 1.6, "#eef2ff", 51]
];
const LINES = [["Betelgeuse", "Bellatrix"], ["Bellatrix", "Mintaka"], ["Mintaka", "Alnilam"], ["Alnilam", "Alnitak"], ["Alnitak", "Saiph"], ["Saiph", "Rigel"], ["Rigel", "Mintaka"], ["Alnitak", "Betelgeuse"],
  ["Dubhe", "Merak"], ["Merak", "Phecda"], ["Phecda", "Megrez"], ["Megrez", "Dubhe"], ["Megrez", "Alioth"], ["Alioth", "Mizar"], ["Mizar", "Alkaid"],
  ["Caph", "Schedar"], ["Schedar", "Navi"], ["Navi", "Ruchbah"], ["Ruchbah", "Segin"], ["Vega", "Deneb"], ["Deneb", "Altair"], ["Altair", "Vega"], ["Castor", "Pollux"]];
const vec = (ra, de) => [Math.cos(de * D) * Math.cos(ra * D), Math.cos(de * D) * Math.sin(ra * D), Math.sin(de * D)];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FAINT = Array.from({ length: 650 }, () => { const z = rnd() * 2 - 1, t = rnd() * 6.283, r = Math.sqrt(1 - z * z); return { v: [r * Math.cos(t), r * Math.sin(t), z], m: 3 + rnd() * 3, tw: rnd() * 6 }; });
const BRIGHT = STARS.map(([name, ra, de, m, c, ly]) => ({ name, v: vec(ra, de), m, c, ly }));
const byName = Object.fromEntries(BRIGHT.map(s => [s.name, s]));
const hash = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

SIMS.siderel = (scr, ctl) => {
  scr.style.background = "#02040b";
  const c = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = W * dpr; c.height = H * dpr; c.className = "sd-canvas"; scr.append(c);
  const x = c.getContext("2d"); x.scale(dpr, dpr);
  const ui = document.createElement("div"); ui.className = "sd-ui";
  ui.innerHTML = `<p class="sd-top"><b>Siderel</b><span>Drag the sky. Tap a star.</span></p><div class="sd-info"><button class="sd-back" type="button">Back to the sky</button><b class="sd-name"></b><span class="sd-ly"></span><small>Planets here are imagined, the star is real.</small></div>`;
  scr.append(ui);
  const card = ui.querySelector(".sd-info");
  let yaw = 80, pitch = 20, vy = .02, vp = 0, fov = 1.15, mode = "sky", focus = null, zoom = 0, sysRot = 0, sysTilt = .35, t = 0, drag = null;
  const view = () => {
    const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D), cp = Math.cos(pitch * D), sp = Math.sin(pitch * D);
    const f = [cp * cy, cp * sy, sp], r = [-sy, cy, 0], u = [-sp * cy, -sp * sy, cp];
    return { f, r, u };
  };
  const proj = (v, V) => {
    const d = v[0] * V.f[0] + v[1] * V.f[1] + v[2] * V.f[2]; if (d < .05) return null;
    const k = 1 / (1 + d) * 2 / fov * (W * .55);   // stereographic: wide, natural looking sky
    return [W / 2 + (v[0] * V.r[0] + v[1] * V.r[1] + v[2] * V.r[2]) * k, H * .46 - (v[0] * V.u[0] + v[1] * V.u[1] + v[2] * V.u[2]) * k];
  };
  const drawSky = V => {
    const g = x.createRadialGradient(W / 2, H * .9, 40, W / 2, H * .5, H * .8);
    g.addColorStop(0, "#0d1530"); g.addColorStop(1, "#02040b"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const s of FAINT) { const p = proj(s.v, V); if (!p) continue; const a = .25 + .2 * Math.sin(t * 2 + s.tw); x.fillStyle = `rgba(220,230,255,${a * (6.5 - s.m) / 3.5})`; x.fillRect(p[0], p[1], 1.1, 1.1); }
    x.strokeStyle = "rgba(140,170,255,.28)"; x.lineWidth = 1;
    for (const [a, b] of LINES) { const p = proj(byName[a].v, V), q = proj(byName[b].v, V); if (!p || !q) continue; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
    for (const s of BRIGHT) {
      const p = proj(s.v, V); s.p = p; if (!p) continue;
      const r = Math.max(1.2, 4.2 - s.m * .9);
      const g2 = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 5); g2.addColorStop(0, s.c); g2.addColorStop(.25, s.c + "66"); g2.addColorStop(1, "transparent");
      x.fillStyle = g2; x.beginPath(); x.arc(p[0], p[1], r * 5, 0, 7); x.fill();
      if (s.m < 1.7) { x.fillStyle = "rgba(220,230,255,.75)"; x.font = "11px " + getComputedStyle(scr).fontFamily; x.fillText(s.name, p[0] + 9, p[1] - 7); }
    }
    // horizon glow
    const hz = x.createLinearGradient(0, H * .78, 0, H); hz.addColorStop(0, "transparent"); hz.addColorStop(1, "rgba(30,60,140,.45)"); x.fillStyle = hz; x.fillRect(0, H * .78, W, H * .22);
  };
  const drawSystem = () => {
    const s = focus, h = hash(s.name), n = 3 + (h % 4);
    x.fillStyle = `rgba(2,4,11,${Math.min(1, zoom * 1.3)})`; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * .36, a = zoom;
    const glow = x.createRadialGradient(cx, cy, 0, cx, cy, 90 * a); glow.addColorStop(0, "#fff"); glow.addColorStop(.1, s.c); glow.addColorStop(.28, s.c + "44"); glow.addColorStop(1, "transparent");
    const planets = [];
    for (let i = 0; i < n; i++) {
      const R = (52 + i * 34 + (h >> (i * 3) & 15)) * a, sp = .9 / Math.pow(i + 1, 1.3), ang = t * sp + (h >> i & 63) / 10 + sysRot;
      planets.push({ R, ang, size: 4.5 + ((h >> (i * 2)) & 7) * 1.1, hue: (h >> (i * 4)) % 360, ring: ((h >> i) & 7) === 3 });
    }
    // orbits
    x.strokeStyle = `rgba(160,190,255,${.22 * a})`;
    for (const p of planets) { x.beginPath(); x.ellipse(cx, cy, p.R, p.R * sysTilt, 0, 0, 7); x.stroke(); }
    const pts = planets.map(p => ({ ...p, px: cx + Math.cos(p.ang) * p.R, py: cy + Math.sin(p.ang) * p.R * sysTilt, front: Math.sin(p.ang) > 0 }));
    const drawP = p => {
      const g = x.createRadialGradient(p.px - p.size * .4, p.py - p.size * .4, 0, p.px, p.py, p.size * a * 1.2);
      g.addColorStop(0, `hsl(${p.hue} 60% 75%)`); g.addColorStop(1, `hsl(${p.hue} 50% 22%)`);
      x.fillStyle = g; x.beginPath(); x.arc(p.px, p.py, p.size * a, 0, 7); x.fill();
      if (p.ring) { x.strokeStyle = `hsla(${p.hue},50%,75%,.6)`; x.beginPath(); x.ellipse(p.px, p.py, p.size * a * 2.1, p.size * a * .6, -.3, 0, 7); x.stroke(); }
    };
    pts.filter(p => !p.front).forEach(drawP);
    x.fillStyle = glow; x.beginPath(); x.arc(cx, cy, 90 * a, 0, 7); x.fill();
    pts.filter(p => p.front).forEach(drawP);
  };
  ctl.loop(dt => {
    t += dt;
    if (!drag) { yaw += vy; pitch += vp; vy += (.02 - vy) * .02; vp *= .94; }
    pitch = Math.max(-30, Math.min(85, pitch));
    if (mode === "fly") {
      // turn the sky towards the star, then dive in
      const want = Math.atan2(focus.v[1], focus.v[0]) / D, wp = Math.asin(focus.v[2]) / D;
      let dy = ((want - yaw + 540) % 360) - 180; yaw += dy * .12; pitch += (wp - pitch) * .12; fov += (.25 - fov) * .07;
      if (Math.abs(dy) < 1 && fov < .35) { mode = "sys"; card.classList.add("on"); }
    }
    if (mode === "sys") { zoom += (1 - zoom) * .08; sysRot += .002; }
    if (mode === "out") { zoom += (0 - zoom) * .15; fov += (1.15 - fov) * .08; if (zoom < .02 && fov > 1.1) { mode = "sky"; zoom = 0; } }
    drawSky(view());
    if (focus && zoom > .01) drawSystem();
  });
  const fly = s => { focus = s; mode = "fly"; zoom = 0; S("open"); ui.querySelector(".sd-name").textContent = s.name; ui.querySelector(".sd-ly").textContent = `${s.ly.toLocaleString("en")} light years away`; };
  const back = () => { mode = "out"; card.classList.remove("on"); S("close"); };
  const toLocal = e => { const r = scr.getBoundingClientRect(), k = r.width / W || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  if (!ctl.demo) {
    scr.addEventListener("pointerdown", e => {
      if (e.target.closest(".sd-back")) return;
      const [px, py] = toLocal(e); drag = { px, py, x0: px, y0: py, moved: 0, tm: performance.now() };
      scr.setPointerCapture && scr.setPointerCapture(e.pointerId);
    });
    scr.addEventListener("pointermove", e => {
      if (!drag) return; const [px, py] = toLocal(e), dx = px - drag.px, dy = py - drag.py;
      drag.moved += Math.abs(dx) + Math.abs(dy); drag.px = px; drag.py = py;
      if (mode === "sky") { yaw -= dx * .18 * fov; pitch += dy * .18 * fov; vy = -dx * .03; vp = dy * .02; }
      else if (mode === "sys") { sysRot += dx * .01; sysTilt = Math.max(.08, Math.min(1, sysTilt + dy * .004)); }
    });
    scr.addEventListener("pointerup", e => {
      if (!drag) return; const d = drag; drag = null;
      if (d.moved < 8 && mode === "sky") {
        let best = null, bd = 30;
        for (const s of BRIGHT) if (s.p) { const q = Math.hypot(s.p[0] - d.x0, s.p[1] - d.y0); if (q < bd) { bd = q; best = s; } }
        if (best) fly(best); else S("ripple", { x: d.x0 / W, oct: 2 });
      }
    });
    ui.querySelector(".sd-back").addEventListener("click", e => { e.stopPropagation(); back(); });
  } else {
    const order = ["Betelgeuse", "Vega", "Sirius", "Polaris", "Arcturus", "Capella"]; let i = 0;
    ctl.script([[2600, () => fly(byName[order[i++ % order.length]])], [5200, back], [1800, () => { vy = .6; }]], 400);
  }
};
})();
