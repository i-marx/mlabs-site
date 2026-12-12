// Portals: every app is a small phone running a live preview of itself.
// Tap one and the full phone opens, where the visitor drives the simulation.
(() => {
"use strict";
const { SIMS, makeCtl, W, H } = window.MLABS_SIMS;
const APPS = window.MLABS_APPS;
const $ = s => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const status = a => a.mystery ? "In the lab" : a.web ? (a.status === "live" ? "Live" : a.status === "lab" ? "In the lab" : "Being built") : { live: "On Google Play", test: "In testing", soon: "Being built", lab: "In the lab" }[a.status];

// one screen = a 360 x 780 stage scaled to its frame
function mount(frame, a, demo) {
  const scr = document.createElement("div");
  scr.className = "scr" + (a.web ? " web" : ""); scr._app = a;
  frame.append(scr);
  const fit = () => { const k = frame.clientWidth / W; scr.style.transform = `scale(${k})`; };
  fit();
  const ro = new ResizeObserver(fit); ro.observe(frame);
  const ctl = makeCtl(scr, demo);
  const rec = window.MLABS_REC && window.MLABS_REC.RECS[a.id];
  try { rec ? window.MLABS_REC.play(scr, ctl, rec) : (SIMS[a.sim || a.id] || SIMS.next)(scr, ctl); } catch (e) { console.warn(a.id, e); }
  const act = window.MLABS_ACTS && window.MLABS_ACTS[a.mystery ? "next" : a.id];
  if (act) try { act({ scr, ctl, frame, device: frame.closest(".device"), demo, a }); } catch (e) { console.warn(a.id, e); }
  return { ctl, scr, stop() { ctl.stop(); ctl.onStop && ctl.onStop(); ro.disconnect(); scr.remove(); } };
}

/* ---------- grid ---------- */
const appGrid = $("#portals"), siteGrid = $("#site-portals");
const cards = [];
APPS.forEach((a, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "portal" + (a.web ? " is-web" : "") + (a.mystery ? " is-mystery" : "");
  b.style.setProperty("--h", a.hue); b.style.setProperty("--s", (a.sat ?? 62) + "%");
  b.setAttribute("aria-label", `${a.mystery ? "Element 19" : a.name}: ${status(a)}. Open the live demo`);
  b.innerHTML = `<span class="device${a.web ? " browser" : ""}"><span class="device-bar">${a.web ? `<i></i><i></i><i></i><em>${a.name}</em>` : ""}</span><span class="frame"></span><span class="sheen"></span></span>
  <span class="p-meta"><span class="p-name">${a.mystery ? "?" : a.name}</span><span class="p-st ${a.status}">${status(a)}</span></span>
  <span class="p-line">${a.short || a.line || a.what}</span>`;
  (a.web ? siteGrid : appGrid).append(b);
  b.addEventListener("click", () => modal.open(i));
  cards[i] = { a, b, frame: b.querySelector(".frame"), live: null };
});

// previews run only while on screen, and only a few at a time stay warm
const io = new IntersectionObserver(es => {
  for (const e of es) {
    const c = cards.find(c => c.b === e.target); if (!c) continue;
    if (e.isIntersecting && !c.live && !modal.isOpen) { c.live = mount(c.frame, c.a, true); if (reduce) c.live.ctl.t(() => c.live && c.live.ctl.pause(true), 900); }
    else if (!e.isIntersecting && c.live) { c.live.stop(); c.live = null; }
  }
}, { rootMargin: "120px 0px" });
cards.forEach(c => io.observe(c.b));
document.addEventListener("visibilitychange", () => cards.forEach(c => c.live && c.live.ctl.pause(document.hidden || modal.isOpen)));

/* ---------- full phone ---------- */
const M = $("#modal"), mFrame = $("#m-frame"), mDevice = $("#m-device");
const modal = {
  isOpen: false, i: -1, live: null, last: null,
  open(i) {
    const a = APPS[i]; this.i = i;
    if (!this.isOpen) { this.last = document.activeElement; M.hidden = false; document.documentElement.classList.add("noscroll"); this.isOpen = true; cards.forEach(c => c.live && c.live.ctl.pause(true)); }
    this.live && this.live.stop();
    M.style.setProperty("--h", a.hue); M.style.setProperty("--s", (a.sat ?? 62) + "%");
    mDevice.className = "device m-device" + (a.web ? " browser" : "");
    $("#m-url").textContent = a.web ? (a.url || "https://" + a.name).replace("https://", "") : "";
    $("#m-fam").textContent = a.fam;
    $("#m-name").textContent = a.mystery ? "Element 19" : a.name;
    const st = (window.MLABS_STORY || {})[a.id]; $(".m-info").scrollTop = 0;
    $("#m-what").textContent = st ? st.story : a.what;
    { const ul = $("#m-feats"); ul.replaceChildren(); (st ? st.feats : []).forEach(f => { const li = document.createElement("li"); li.textContent = f; ul.append(li); }); ul.hidden = !st; }
    { const rec = window.MLABS_REC && window.MLABS_REC.RECS[a.id]; const tt = (rec && rec.tryText) || a.tryText || ""; $("#m-try").textContent = tt; $("#m-try").hidden = !tt; }
    $("#m-facts").innerHTML = `<dt>Price</dt><dd>${a.price}</dd><dt>Status</dt><dd>${status(a)}</dd>${st ? `<dt>Made for</dt><dd>${st.who}</dd><dt>Languages</dt><dd>${st.langs}</dd>` : ""}${a.web || a.mystery ? "" : "<dt>Ads</dt><dd>None, ever</dd><dt>Account</dt><dd>" + (a.acct || "Not needed") + "</dd>"}`;
    const play = a.play || (a.status === "live" && a.pkg ? `https://play.google.com/store/apps/details?id=${a.pkg}` : "");
    const btns = [];
    if (play) btns.push(`<a class="btn" href="${play}" target="_blank" rel="noopener noreferrer">Get it on Google Play</a>`);
    if (a.url) btns.push(`<a class="btn" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit ${a.name}</a>`);
    if (a.site) btns.push(`<a class="btn ghost" href="${a.site}" target="_blank" rel="noopener noreferrer">${a.site.replace("https://", "")}</a>`);
    if (!btns.length) btns.push(a.mystery ? `<span class="note">Guess what it is: <a href="mailto:hello@mlabs.lt?subject=Element%2019">hello@mlabs.lt</a></span>`
      : `<span class="note">${a.web ? "Not public yet." : "Coming to Google Play."} Early look: <a href="mailto:hello@mlabs.lt?subject=${encodeURIComponent(a.name)}">hello@mlabs.lt</a></span>`);
    $("#m-cta").innerHTML = btns.join(" ");
    $("#m-count").textContent = `${i + 1} / ${APPS.length}`;
    M.classList.remove("in"); void M.offsetWidth; M.classList.add("in");
    requestAnimationFrame(() => { this.live = mount(mFrame, a, false); });
    try { history.replaceState(null, "", "#" + a.id); } catch (e) {}
    $("#m-close").focus({ preventScroll: true });
  },
  close() {
    if (!this.isOpen) return;
    this.live && this.live.stop(); this.live = null; this.isOpen = false;
    M.hidden = true; document.documentElement.classList.remove("noscroll");
    cards.forEach(c => c.live && c.live.ctl.pause(false));
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    this.last && this.last.focus && this.last.focus({ preventScroll: true });
  },
  step(d) { this.open((this.i + d + APPS.length) % APPS.length); }
};
$("#m-close").addEventListener("click", () => modal.close());
$("#m-prev").addEventListener("click", () => modal.step(-1));
$("#m-next").addEventListener("click", () => modal.step(1));
M.addEventListener("click", e => { if (e.target === M || e.target.classList.contains("m-back")) modal.close(); });
// swipe between apps on the info side
addEventListener("keydown", e => {
  if (!modal.isOpen) return;
  const t = e.target, typing = t && /^(INPUT|TEXTAREA)$/.test(t.tagName);
  if (e.key === "Escape") modal.close();
  else if (!typing && e.key === "ArrowRight") modal.step(1);
  else if (!typing && e.key === "ArrowLeft") modal.step(-1);
  else if (e.key === "Tab") { const f = [...M.querySelectorAll("button,a,input")].filter(x => x.offsetParent); const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
});

// easter egg kept: type an app's name anywhere to open it; a lone S shuffles
const typed = { s: "", t: 0, h: 0 };
addEventListener("keydown", e => {
  if (modal.isOpen) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) || e.metaKey || e.ctrlKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key)) return;
  const now = performance.now(); if (now - typed.t > 1500) typed.s = "";
  typed.s = (typed.s + e.key.toLowerCase()).slice(-12); typed.t = now; clearTimeout(typed.h);
  const hit = APPS.findIndex(a => { const n = String(a.name).toLowerCase().replace(/[^a-z]/g, ""); return n.length >= 4 && typed.s.endsWith(n); });
  if (hit >= 0) { typed.s = ""; return modal.open(hit); }
  if (typed.s === "s") typed.h = setTimeout(() => { if (typed.s === "s") { typed.s = ""; modal.open(Math.floor(Math.random() * APPS.length)); } }, 600);
});
const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)), i = APPS.findIndex(a => a.id === id); if (i >= 0) modal.open(i); };
setTimeout(fromHash, 80);
addEventListener("hashchange", fromHash);
})();
