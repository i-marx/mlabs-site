// Bottom call to action: the last word cycles through what we build (scrambling in),
// letters lean away from the pointer, and the glow follows it. Clicking goes to /work/.
(() => {
  const big = document.querySelector(".ask-big"), wordEl = document.querySelector(".ask-word"), sec = document.querySelector(".ask");
  if (!big || !wordEl) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const words = [["your app", 320], ["your website", 200], ["an AI agent", 160], ["your SMM on autopilot", 30], ["your books on autopilot", 120], ["a Telegram bot", 205], ["your dashboard", 260], ["your next idea", 48]];
  const glyphs = "abcdefghijklmnopqrstuvwxyz#%&*+=?";
  let i = 0, timer = 0, raf = 0;
  const split = (el, text) => {
    // Letters grouped per word so a word never breaks across lines
    const out = [];
    text.split(" ").forEach((w, wi) => {
      if (wi) { const sp = document.createElement("span"); sp.className = "ch sp"; sp.textContent = " "; out.push(sp); }
      const word = document.createElement("span"); word.className = "wd";
      [...w].forEach(c => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; word.append(s); });
      out.push(word);
    });
    el.replaceChildren(...out);
  };
  split(big.querySelector(".ask-lead"), "We build");
  split(wordEl, words[0][0]);
  sec.style.setProperty("--ah", words[0][1]);
  const scrambleTo = (text) => {
    cancelAnimationFrame(raf);
    if (reduce) { split(wordEl, text); return; }
    const start = performance.now(), dur = 650;
    const step = now => {
      const t = Math.min(1, (now - start) / dur), done = Math.floor(t * text.length);
      let out = "";
      for (let k = 0; k < text.length; k++) out += k < done || text[k] === " " ? text[k] : glyphs[(Math.random() * glyphs.length) | 0];
      split(wordEl, out);
      if (t < 1) raf = requestAnimationFrame(step); else split(wordEl, text);
    };
    raf = requestAnimationFrame(step);
  };
  const next = () => { i = (i + 1) % words.length; sec.style.setProperty("--ah", words[i][1]); scrambleTo(words[i][0]); };
  // Only cycle while the section is on screen
  const io = new IntersectionObserver(es => es.forEach(e => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(next, 2300);
  }), { threshold: .3 });
  io.observe(sec);
  if (reduce) return;
  // Letters lean away from the pointer; the glow follows it
  sec.addEventListener("pointermove", e => {
    const r = sec.getBoundingClientRect();
    sec.style.setProperty("--ax", ((e.clientX - r.left) / r.width * 100) + "%");
    sec.style.setProperty("--ay", ((e.clientY - r.top) / r.height * 100) + "%");
    big.querySelectorAll(".ch").forEach(ch => {
      const b = ch.getBoundingClientRect(), dx = b.left + b.width / 2 - e.clientX, dy = b.top + b.height / 2 - e.clientY;
      const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 220);
      ch.style.transform = f ? `translate(${dx / d * f * 18}px,${dy / d * f * 26 - f * 10}px) rotate(${dx / d * f * 12}deg)` : "";
    });
  });
  sec.addEventListener("pointerleave", () => big.querySelectorAll(".ch").forEach(ch => ch.style.transform = ""));
  // Tap or click: letters jump in a wave before the page opens
  sec.querySelector(".ask-link").addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const href = e.currentTarget.href;
    big.querySelectorAll(".ch").forEach((ch, k) => setTimeout(() => { ch.style.transform = "translateY(-0.35em) rotate(-6deg)"; setTimeout(() => ch.style.transform = "", 180); }, k * 18));
    setTimeout(() => location.href = href, 420);
  });
})();
