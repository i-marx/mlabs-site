// Dynamic pricing: prices follow how booked the studio is (load.json, updated by HQ when work is won or delivered).
(() => {
  const nice = v => v < 100 ? Math.max(9, Math.round((v + 1) / 10) * 10 - 1) : Math.round((v + 10) / 100) * 100 - 10;
  const LEVELS = [
    [0.34, 1, "quiet", "prices are at their lowest"],
    [0.67, 1.2, "steady", "prices are up a little"],
    [0.99, 1.45, "busy", "only a few slots left"],
    [Infinity, 1.7, "full", "new work joins the queue"]
  ];
  fetch("../load.json", { cache: "no-store" }).then(r => r.json()).then(L => {
    const used = Math.max(0, L.booked) / Math.max(1, L.slots);
    const [, k, name, note] = LEVELS.find(l => used <= l[0]);
    if (k !== 1) document.querySelectorAll(".pz").forEach(el => {
      const base = +el.dataset.eur; if (base >= 20) el.textContent = "€" + nice(base * k).toLocaleString("en-US");
    });
    const p = document.getElementById("wk-load"); if (!p) return;
    // the bar shows real work in the lab: one tick per product in build, test or store review (HQ keeps "lab" current)
    const lab = Math.max(0, L.lab | 0), rate = { quiet: "launch rate", steady: "standard rate", busy: "peak rate", full: "waitlist" }[name];
    p.innerHTML = "";
    const bar = document.createElement("span"); bar.className = "wk-bar"; bar.setAttribute("aria-hidden", "true");
    for (let i = 0; i < Math.max(24, lab); i++) { const t = document.createElement("i"); if (i < lab) { t.className = "on"; t.style.animationDelay = (i * 0.0618).toFixed(3) + "s"; } bar.append(t); }
    const txt = document.createElement("span");
    txt.textContent = `In the lab now: ${lab} products in build, test or store review. Client prices: ${rate}.`;
    p.append(bar, txt); p.hidden = false;
  }).catch(() => {});
})();
