// Builds a plain page per app at /<id>/ from apps.js and stories.js.
// Run from the repo root: node tools/app-pages.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("apps.js", "utf8"), ctx);
vm.runInContext(fs.readFileSync("stories.js", "utf8"), ctx);
const APPS = ctx.window.MLABS_APPS, STORY = ctx.window.MLABS_STORY || {};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://mlabs.goatcounter.com; connect-src 'self' https://mlabs.goatcounter.com; object-src 'none'; base-uri 'none'; form-action 'none'; upgrade-insecure-requests";
const statusText = a => a.status === "live" ? "On Google Play" : a.status === "test" ? "In closed testing on Google Play" : a.status === "lab" ? "In the lab" : "Being built";
let n = 0;
for (const a of APPS) {
  if (a.web || a.mystery) continue;
  const st = STORY[a.id] || {};
  const dir = a.id;
  const recId = a.id.replace(/-/g, "");
  const poster = fs.existsSync(path.join("rec", recId, "poster.jpg")) ? `../rec/${recId}/poster.jpg` : "";
  const privacy = fs.existsSync(path.join(dir, "privacy", "index.html"));
  const play = a.play || (a.status === "live" && a.pkg ? `https://play.google.com/store/apps/details?id=${a.pkg}` : "");
  const desc = `${a.name}: ${a.line}. ${a.what || ""}`.slice(0, 158);
  const btns = [];
  if (play) btns.push(`<a class="ap-btn" href="${esc(play)}" target="_blank" rel="noopener noreferrer">Get it on Google Play</a>`);
  btns.push(`<a class="ap-btn ghost" href="../#${esc(a.id)}">Try it on mlabs.lt</a>`);
  if (a.site) btns.push(`<a class="ap-btn ghost" href="${esc(a.site)}" target="_blank" rel="noopener noreferrer">${esc(a.site.replace("https://", ""))}</a>`);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(a.name)}: ${esc(a.line)} | m.labs</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="https://mlabs.lt/${esc(a.id)}/">
<meta property="og:title" content="${esc(a.name)}: ${esc(a.line)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="https://mlabs.lt/${esc(a.id)}/"><meta property="og:image" content="https://mlabs.lt/og-2026.jpg">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="stylesheet" href="../fonts/fonts.css">
<link rel="stylesheet" href="../privacy.css"></head>
<body style="--h:${a.hue};--s:${a.sat ?? 62}%">
<header class="pp-top"><a class="pp-home" href="../">m<span>.</span>labs</a></header>
<main class="pp ap">
<p class="pp-app">${esc(a.fam)}</p>
<h1>${esc(a.name)}</h1>
<p class="ap-line">${esc(a.line)}</p>
${poster ? `<img class="ap-shot" src="${poster}" alt="${esc(a.name)} running on a phone" width="540" height="1204" loading="lazy">` : ""}
<p class="ap-story">${esc(st.story || a.what)}</p>
${st.feats ? `<ul class="pp-sum">${st.feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
<dl class="ap-facts"><dt>Price</dt><dd>${esc(a.price)}</dd><dt>Status</dt><dd>${statusText(a)}</dd>${st.who ? `<dt>Made for</dt><dd>${esc(st.who)}</dd>` : ""}${st.langs ? `<dt>Languages</dt><dd>${esc(st.langs)}</dd>` : ""}<dt>Ads</dt><dd>None, ever</dd><dt>Account</dt><dd>${esc(a.acct || "Not needed")}</dd></dl>
<p class="ap-cta">${btns.join(" ")}</p>
${play ? "" : `<p class="ap-note">Coming to Google Play. Early look: <a href="mailto:hello@mlabs.lt?subject=${encodeURIComponent(a.name)}">hello@mlabs.lt</a></p>`}
</main>
<footer class="pp-foot">m.labs, Lithuania. <a href="../">All apps</a> &nbsp; <a href="mailto:hello@mlabs.lt">hello@mlabs.lt</a> &nbsp; <a href="https://t.me/marius" target="_blank" rel="noopener">Telegram</a>${privacy ? ` &nbsp; <a href="privacy/">Privacy policy</a>` : ""}</footer>
<script src="../guard.js"></script>
<script src="/gc.js" async></script>
</body></html>
`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  n++;
}
console.log(`wrote ${n} app pages`);
