// mlabs.lt: never run inside someone else's frame (clickjacking), and say hello to curious developers.
(() => {
  if (/(^|\.)mlabs\.lt$/.test(location.hostname) && window.top !== window.self) {
    try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = "none"; }
  }
})();
// For whoever opens DevTools here.
(() => {
  try {
    console.log("%cm.labs", "font:800 42px system-ui,sans-serif;letter-spacing:-2px");
    console.log("You opened the console, so you like to see how things work. So do we.\nNo trackers, no cookies, no framework: just one page and a table of small apps.\nThe dot in the logo keeps time. Tap it.\nSay hi: hello@mlabs.lt");
  } catch (e) {}
})();
