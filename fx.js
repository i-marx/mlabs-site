// m.labs show-off layer: living background, glass, particle logo, tilt, reveals and a few hidden tricks.
(() => {
"use strict";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const APPS = window.MLABS_APPS || [];
const S = (n, o) => window.MLABS_SND && window.MLABS_SND.play(n, o);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ptr = fine ? { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, down: 0 } : { x: -9999, y: -9999, tx: -9999, ty: -9999, down: 0 };
addEventListener("pointermove", e => { ptr.tx = e.clientX; ptr.ty = e.clientY; }, { passive: true });
["pointerup", "pointercancel"].forEach(t => addEventListener(t, e => { if (e.pointerType !== "mouse") { ptr.tx = -9999; ptr.ty = -9999; } }));
document.documentElement.classList.add("fx");

/* ---------- 1. living background: a liquid aurora drawn on the GPU ---------- */
const bg = document.createElement("canvas"); bg.className = "fx-bg"; bg.setAttribute("aria-hidden", "true");
document.body.prepend(bg);
const gl = bg.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
let hueNow = 318, hueGoal = 318, bgOn = !!gl;
if (gl) {
  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float h;uniform float s;
vec3 hsl(float H,float S,float L){vec3 k=clamp(abs(mod(H*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return L+S*(k-.5)*(1.-abs(2.*L-1.));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),
 c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/r;vec2 q=(gl_FragCoord.xy-.5*r)/r.y;
 float T=t*.035;
 vec2 w=vec2(fbm(q*1.4+vec2(T,-T)),fbm(q*1.4+vec2(-T*.7,T*1.3)+5.2));
 float f=fbm(q*1.8+w*2.2+vec2(0.,s*.6));
 vec2 mp=(m-.5*r)/r.y;float md=exp(-3.5*length(q-mp));
 float band=smoothstep(.25,.95,f)*(.55+.45*sin(q.x*2.+T*6.+w.y*4.));
 float wh=(285.+clamp((w.x-.3)*200.+uv.x*55.+band*25.,0.,95.))/360.;
 vec3 c1=hsl(fract(wh),.9,.55),c2=hsl(fract(wh+.07),.85,.5),c3=hsl(296./360.,.7,.22),ac=hsl(fract(h/360.),.8,.5);
 vec3 col=mix(c3,c1,w.x);col=mix(col,c2,band);col=mix(col,ac,.12);
 float glow=band*.5+f*f*.26+md*.3;
 vec3 o=col*glow;
 o*=smoothstep(1.25,.15,length(uv-vec2(.5,.45)))*.9+.1;
 o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.018;
 gl_FragColor=vec4(o,1.);}`;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) bgOn = false;
  else {
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k), uR = U("r"), uT = U("t"), uM = U("m"), uH = U("h"), uS = U("s");
    const scale = .5;
    const size = () => { bg.width = Math.ceil(innerWidth * scale); bg.height = Math.ceil(innerHeight * scale); gl.viewport(0, 0, bg.width, bg.height); };
    size(); addEventListener("resize", size);
    // the colour follows what you look at: each app's hue as you pass it
    const hueOf = el => { const v = getComputedStyle(el).getPropertyValue("--h"); return v ? parseFloat(v) : null; };
    const io2 = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { const v = hueOf(en.target); if (v != null && !isNaN(v)) hueGoal = v; } }), { rootMargin: "-45% 0px -45% 0px" });
    setTimeout(() => $$(".portal").forEach(p => io2.observe(p)), 600);
    const t0 = performance.now(); let vis = true;
    document.addEventListener("visibilitychange", () => { vis = !document.hidden; if (vis) requestAnimationFrame(frame); });
    function frame(now) {
      let d = ((hueGoal - hueNow + 540) % 360) - 180; hueNow = (hueNow + d * .02 + 360) % 360;
      gl.uniform2f(uR, bg.width, bg.height); gl.uniform1f(uT, (now - t0) / 1000 * (reduce ? .5 : 1));
      gl.uniform2f(uM, ptr.x * scale, (innerHeight - ptr.y) * scale); gl.uniform1f(uH, hueNow);
      gl.uniform1f(uS, scrollY / innerHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (vis) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.MLABS_FX = { setHue: v => { hueGoal = v; }, hue: () => hueNow };
  }
}
if (!bgOn) bg.classList.add("off");

/* ---------- 2. pointer easing, glass sheen, portal tilt ---------- */
(function loop() {
  ptr.x += (ptr.tx - ptr.x) * .12; ptr.y += (ptr.ty - ptr.y) * .12;
  document.documentElement.style.setProperty("--px", (ptr.x / innerWidth).toFixed(3));
  document.documentElement.style.setProperty("--py", (ptr.y / innerHeight).toFixed(3));
  requestAnimationFrame(loop);
})();
document.addEventListener("pointermove", e => {
  const g = e.target.closest && e.target.closest(".glass,.portal .device");
  if (!g) return;
  const r = g.getBoundingClientRect();
  g.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
  g.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
}, { passive: true });
if (fine && !reduce) {
  document.addEventListener("pointermove", e => {
    const p = e.target.closest && e.target.closest(".portal");
    $$(".portal.tilt").forEach(x => { if (x !== p) { x.classList.remove("tilt"); x.style.removeProperty("--rx"); x.style.removeProperty("--ry"); } });
    if (!p) return;
    const r = p.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
    p.classList.add("tilt"); p.style.setProperty("--rx", (-dy * 14).toFixed(2) + "deg"); p.style.setProperty("--ry", (dx * 16).toFixed(2) + "deg");
  }, { passive: true });
}

/* ---------- 3. glass everywhere ---------- */
["#about .about-text", ".pulse", ".foot"].forEach(s => { const e = $(s); e && e.classList.add("glass"); });
$$(".about-nums > div, .rule, .tier").forEach(e => e.classList.add("glass"));
const m = $(".m-info"); m && m.classList.add("glass", "glass-deep");

// a floating glass bar that appears once you leave the hero
const bar = document.createElement("nav"); bar.className = "fx-bar glass"; bar.setAttribute("aria-label", "Sections");
bar.innerHTML = `<a class="fx-mark" href="#top">m<i>.</i>labs</a><a href="#table">Apps</a><a href="#site-portals">Websites</a><a href="#about">About</a><a href="work/">Hire us</a><a class="fx-mail" href="mailto:hello@mlabs.lt">Say hello</a>`;
document.body.append(bar);
new IntersectionObserver(([en]) => bar.classList.toggle("on", !en.isIntersecting), { threshold: .25 }).observe($(".hero"));
// scroll progress line inside the bar
addEventListener("scroll", () => {
  const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  bar.style.setProperty("--prog", p.toFixed(4));
}, { passive: true });

/* ---------- 4. the word "labs" is made of particles ---------- */
const labs = $(".logo-labs");
if (labs) {
  const cv = document.createElement("canvas"); cv.className = "fx-labs"; cv.setAttribute("aria-hidden", "true");
  $(".hero").append(cv);
  const c = cv.getContext("2d"); let P = [], W = 0, Hh = 0, ox = 0, oy = 0, DPR = Math.min(devicePixelRatio || 1, 2), on = true, burst = 0;
  function build() {
    const r = labs.getBoundingClientRect(), hr = $(".hero").getBoundingClientRect(), cs = getComputedStyle(labs);
    W = Math.ceil(r.width + 160); Hh = Math.ceil(r.height + 160); ox = r.left - hr.left - 80; oy = r.top - hr.top - 80;
    cv.style.left = ox + "px"; cv.style.top = oy + "px"; cv.style.width = W + "px"; cv.style.height = Hh + "px";
    cv.width = W * DPR; cv.height = Hh * DPR; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const off = document.createElement("canvas"); off.width = W; off.height = Hh; const o = off.getContext("2d");
    o.fillStyle = "#fff"; o.textBaseline = "alphabetic";
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    try { o.fontStretch = parseFloat(cs.fontStretch) <= 80 ? "condensed" : parseFloat(cs.fontStretch) <= 90 ? "semi-condensed" : "normal"; } catch (e) {}
    try { o.letterSpacing = cs.letterSpacing; } catch (e) {}
    // place the text exactly where the DOM draws it: measure the baseline with a probe
    const probe = document.createElement("span"); probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    labs.append(probe); const base = probe.getBoundingClientRect().top - r.top; probe.remove();
    o.fillText(labs.textContent.trim(), 80, 80 + base);
    const d = o.getImageData(0, 0, W, Hh).data, step = innerWidth < 600 ? 2 : Math.max(3, Math.round(parseFloat(cs.fontSize) / 70));
    const old = P; P = [];
    for (let y = 0; y < Hh; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 140) {
      const q = old[P.length];
      P.push({ hx: x, hy: y, x: q ? q.x : x + (Math.random() - .5) * 600, y: q ? q.y : y + (Math.random() - .5) * 400, vx: 0, vy: 0, hue: APPS[(Math.random() * APPS.length) | 0]?.hue ?? 200, s: step * .8 });
    }
    // fit the sampled word onto the real glyph box so it sits exactly on the DOM text
    if (P.length) {
      const rg = document.createRange(); rg.selectNodeContents(labs); const tb = rg.getBoundingClientRect();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.hx); x1 = Math.max(x1, p.hx); y0 = Math.min(y0, p.hy); y1 = Math.max(y1, p.hy); }
      const gx0 = tb.left - r.left + 80, gx1 = gx0 + tb.width - step * .5, k = (gx1 - gx0) / Math.max(1, x1 - x0);
      // keep heights (baseline probe is exact), fit only the width, which depends on the browser's letter spacing
      if (k > .7 && k < 1.3) for (const p of P) p.hx = gx0 + (p.hx - x0) * k;
    }
    labs.classList.add("fx-hidden");
  }
  const go = () => { build(); draw(); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 50));
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 150); });
  new IntersectionObserver(([en]) => { on = en.isIntersecting; if (on) requestAnimationFrame(draw); }).observe($(".hero"));
  $(".hero").addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (const p of P) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) + 1; if (d < 260) { const f = (260 - d) * .9; p.vx += dx / d * f * .25; p.vy += dy / d * f * .25; } }
    burst = 1;
  });
  function draw() {
    if (!on || !P.length) return;
    const r = cv.getBoundingClientRect(), mx = ptr.tx - r.left, my = ptr.ty - r.top;
    c.clearRect(0, 0, W, Hh);
    const R = 90;
    for (const p of P) {
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R * R) { const d = Math.sqrt(d2) + .1, f = (R - d) / R; p.vx += dx / d * f * 3.2; p.vy += dy / d * f * 3.2; }
      p.vx += (p.hx - p.x) * .045; p.vy += (p.hy - p.y) * .045;
      p.vx *= .82; p.vy *= .82; p.x += p.vx; p.y += p.vy;
      const sp = Math.min(1, (Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y)) / 40);
      c.fillStyle = sp > .05 ? `hsl(${p.hue} 85% ${88 - sp * 26}%)` : "#f4f4f1";
      c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    requestAnimationFrame(draw);
  }
}

/* ---------- 5. one orchestrated reveal per section, numbers count up ---------- */
if (!reduce) {
  const els = $$(".apps-head, .portal, .about-text, .about-nums > div, .rule, .foot > *");
  els.forEach(e => e.classList.add("rv"));
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const e = en.target, sib = [...e.parentNode.children].filter(x => x.classList.contains("rv"));
    e.style.setProperty("--d", Math.min(sib.indexOf(e), 8) * 70 + "ms");
    e.classList.add("in"); io.unobserve(e);
    const dt = e.querySelector && e.querySelector(":scope > dt");
    if (dt && /^\d+$/.test(dt.textContent)) {
      const to = +dt.textContent, t0 = performance.now();
      const tick = n => { const k = Math.min(1, (n - t0) / 1100), v = Math.round(to * (1 - Math.pow(1 - k, 3))); if (dt.textContent !== String(v) && v % Math.max(1, Math.ceil(to / 8)) === 0) S("count"); dt.textContent = v; if (k < 1) requestAnimationFrame(tick); };
      dt.textContent = "0"; requestAnimationFrame(tick);
    }
  }), { threshold: .12 });
  setTimeout(() => $$(".rv").forEach(e => io.observe(e)), 300);
}

/* ---------- 6. tricks, never explained on the page ---------- */
// Tremo: shake your phone and the screen becomes a torch for a moment
let shakes = [], lastA = null;
const torch = () => {
  S("torch"); const f = document.createElement("div"); f.className = "fx-torch"; document.body.append(f);
  navigator.vibrate && navigator.vibrate([40, 60, 40]);
  setTimeout(() => f.remove(), 1600);
};
addEventListener("devicemotion", e => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  if (lastA) {
    const j = Math.abs(a.x - lastA.x) + Math.abs(a.y - lastA.y) + Math.abs(a.z - lastA.z), now = Date.now();
    if (j > 32) { shakes = shakes.filter(t => now - t < 900); if (!shakes.length || now - shakes[shakes.length - 1] > 140) shakes.push(now); if (shakes.length >= 3) { shakes = []; torch(); } }
  }
  lastA = { x: a.x, y: a.y, z: a.z };
});
// type "shake" on a computer for the same light
// Zenataro: hold still on an empty spot for 2.5 s and the page locks for 10 s
let holdT = 0, hx = 0, hy = 0;
addEventListener("pointerdown", e => {
  if (e.target.closest("a,button,.hero,.modal,.portal,input,canvas.fx-labs")) return;
  hx = e.clientX; hy = e.clientY;
  holdT = setTimeout(lock, 2500);
});
addEventListener("pointermove", e => { if (holdT && Math.hypot(e.clientX - hx, e.clientY - hy) > 12) { clearTimeout(holdT); holdT = 0; } }, { passive: true });
["pointerup", "pointercancel"].forEach(t => addEventListener(t, () => { clearTimeout(holdT); holdT = 0; }));
function lock() {
  holdT = 0; if ($(".fx-lock")) return;
  const L = document.createElement("div"); L.className = "fx-lock"; L.setAttribute("role", "status");
  L.innerHTML = `<div class="fx-lock-card glass glass-deep"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="fx-ring" cx="60" cy="60" r="52"/></svg><b>10</b><p>Focus. This page is locked.</p><small>Zenataro does this to your whole phone.</small></div>`;
  document.body.append(L); requestAnimationFrame(() => L.classList.add("on")); S("lock");
  let n = 10; const b = L.querySelector("b");
  const iv = setInterval(() => { n--; b.textContent = n; S(n > 0 ? "second" : "unlock", { last: n <= 3 }); if (n <= 0) { clearInterval(iv); L.classList.remove("on"); setTimeout(() => L.remove(), 600); } }, 1000);
}
// keys: "shake" lights the torch, "focus" locks, "aurora" spins the colours
let typed = "";
addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input,textarea")) return;
  if (e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-8);
  if (typed.endsWith("shake")) { typed = ""; torch(); }
  else if (typed.endsWith("focus")) { typed = ""; lock(); }
  else if (typed.endsWith("aurora")) { typed = ""; S("aurora"); let k = 0; const sp = setInterval(() => { hueGoal = (hueGoal + 40) % 360; if (++k > 18) clearInterval(sp); }, 160); }
});
})();
