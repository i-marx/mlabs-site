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
    const free = Math.max(0, L.slots - L.booked);
    p.innerHTML = "";
    const dot = document.createElement("i"); dot.className = "wk-load-dot " + name;
    p.append(dot, `Studio load: ${name}. ${free} of ${L.slots} build slots open, ${note}.`);
    p.hidden = false;
  }).catch(() => {});
})();
