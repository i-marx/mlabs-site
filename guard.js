// mlabs.lt: never run inside someone else's frame (clickjacking), and say hello to curious developers.
(() => {
  if (/(^|\.)mlabs\.lt$/.test(location.hostname) && window.top !== window.self) {
    try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = "none"; }
  }
})();
