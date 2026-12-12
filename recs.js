/* Real app recordings shown as if the app were running in the phone.
   Each entry: idle = a seamless loop of the app at rest; spots = tap areas
   (fractions of the screen) that play the real recorded response, then
   return to the idle loop. Every clip starts and ends on the idle frame,
   so the swap is invisible. An app with no entry keeps its drawn sim. */
(() => {
  const A = 1280 / 2856; // recorded on the Pixel 10 Pro virtual phone
  const R = (app, tryText, spots) => ({ idle: `rec/${app}/idle.mp4?v=1212`, poster: `rec/${app}/poster.jpg`, aspect: A, tryText, spots });
  const S = (label, app, clip, x, y, w, h, sfx) => ({ label, clip: `rec/${app}/${clip}.mp4`, x, y, w, h, sfx });
  const buzz = t => ({ buzz: t });
  const W = 390 / 844; // websites, recorded in a phone browser
  const RW = (app, tryText, spots) => ({ idle: `rec/${app}/idle.mp4`, poster: `rec/${app}/poster.jpg`, aspect: W, tryText, spots });
  const RECS = window.MLABS_RECS || {
    gramcoin: RW("gramcoin", "This is the real site. Tap Buy Gram, or scroll the page.", [
      S("Open Buy Gram", "gramcoin", "buy", .03, .56, .94, .06),
      S("Scroll the page", "gramcoin", "scroll", .03, .7, .94, .28)]),
    pasistatyk: RW("pasistatyk", "This is the real site. Tap Maketas, or scroll the page.", [
      S("Open Maketas", "pasistatyk", "maketas", .02, .055, .2, .05),
      S("Scroll the page", "pasistatyk", "scroll", .03, .26, .94, .2)]),
    septikai: RW("septikai", "This is the real site. Tap Po žeme to see underground, or zoom with +.", [
      S("Show underground", "septikai", "under", .76, .225, .18, .045),
      S("Zoom in", "septikai", "zoom", .83, .395, .12, .055)]),
    terra: R("terra", "This is Terra's real Earth, drawn by the wallpaper's own engine and sped up through one full turn, from the day side to the night side and back.", []),
    "m-dot": R("mdot", "This is the real launcher with a full phone of apps in colour. The glass column on the right is quick launch. Tap to open the app drawer.", [
      S("Open the app drawer", "mdot", "drawer", .05, .25, .9, .65)]),
    "m-dash": R("mdash", "This is the real launcher. Tap kithe to open an app, or tap search.", [
      S("Open kithe", "mdash", "open", .19, .487, .1, .024),
      S("Search apps", "mdash", "search", .05, .515, .9, .035)]),
    enkirai: R("enkirai", "This is the real app. Tap the orb to start listening, or pick Interview.", [
      S("Start listening", "enkirai", "listen", .3, .2, .4, .25),
      S("Interview mode", "enkirai", "modes", .06, .535, .28, .045)]),
    tremo: R("tremo", "This is the real app. Tap a gesture or Test your shake.", [
      S("Open Chop chop", "tremo", "chop", .05, .484, .9, .067, buzz([.1])),
      S("Open Flip to sleep", "tremo", "flip", .05, .643, .9, .067, buzz([.1])),
      S("Open Test your shake", "tremo", "test", .05, .85, .9, .067, buzz([.1, 1.4, 1.9, 2.4]))]),
    zenataro: R("zenataro", "This is the real app. Tap 45 min, minus, or the settings icon.", [
      S("Pick 45 minutes", "zenataro", "preset", .46, .56, .14, .05),
      S("Take 5 minutes off", "zenataro", "minus", .07, .36, .14, .07),
      S("Open settings", "zenataro", "settings", .03, .06, .12, .06)]),
    kvitra: R("kvitra", "This is the real app. Tap the invoice, Nauja sąskaita or Apžvalga.", [
      S("Open invoice KV-0001", "kvitra", "invoice", .03, .287, .94, .081),
      S("New invoice", "kvitra", "new", .56, .812, .4, .058),
      S("Open overview", "kvitra", "stats", .6, .897, .2, .072)]),
    tonaro: R("tonaro", "This is the real app. Tap play to hear it, or open the tuner.", [
      S("Start the metronome", "tonaro", "play", .4, .57, .2, .09, { beat: { bpm: 120, from: .1, to: 6.6, bar: 4 } }),
      S("Open the tuner", "tonaro", "tuner", .26, .9, .2, .06)]),
    siderel: R("siderel", "This is the real app. Tap Mirfak, or open Events.", [
      S("Tap the star Mirfak", "siderel", "star", .2, .34, .2, .08),
      S("Open sky events", "siderel", "events", .4, .9, .17, .06)]),
    aerivo: R("aerivo", "This is the real app. Tap an hour, or the forecast below.", [
      S("Check 1 AM", "aerivo", "hour", .02, .33, .96, .1),
      S("Scroll the forecast", "aerivo", "scroll", .05, .5, .9, .4)]),
    kithe: R("kithe", "This is the real world. Tap a kithling to meet them.", [
      S("Meet Demmio", "kithe", "demmio", .29, .82, .12, .07),
      S("Meet Biseel", "kithe", "biseel", .48, .82, .12, .07)]),
  };

  let ac = null;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { ac = null; } return ac; };
  // a phone vibrating on a table: low buzz with a fast flutter
  function buzzAt(t0, len = .32) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.value = 165; m.frequency.value = 28; mg.gain.value = .5;
    f.type = "lowpass"; f.frequency.value = 700;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.22, t0 + .02); g.gain.setValueAtTime(.22, t0 + len - .04); g.gain.linearRampToValueAtTime(0, t0 + len);
    m.connect(mg); mg.connect(g.gain); o.connect(f); f.connect(g); g.connect(a.destination);
    o.start(t0); m.start(t0); o.stop(t0 + len + .05); m.stop(t0 + len + .05);
    try { navigator.vibrate && navigator.vibrate(Math.round(len * 1000)); } catch (e) {}
  }
  function tickAt(t0, accent) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = accent ? 1760 : 1320; o.type = "square";
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(accent ? .18 : .11, t0 + .002); g.gain.exponentialRampToValueAtTime(.0001, t0 + .04);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + .06);
  }
  function sfx(spec) {
    const a = audio(); if (!a || !spec) return;
    const now = a.currentTime + .03;
    (spec.buzz || []).forEach(t => buzzAt(now + t));
    if (spec.beat) { const b = spec.beat, step = 60 / b.bpm; for (let t = b.from, i = 0; t < b.to; t += step, i++) tickAt(now + t, i % (b.bar || 4) === 0); }
  }

  function play(scr, ctl, r) {
    scr.classList.add("rec");
    const stage = document.createElement("div");
    stage.className = "rec-stage";
    stage.style.aspectRatio = String(r.aspect || 360 / 780);
    scr.append(stage);
    const mk = () => {
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.disablePictureInPicture = true;
      v.setAttribute("disableremoteplayback", ""); v.setAttribute("aria-hidden", "true");
      v.className = "rec-v"; stage.append(v); return v;
    };
    const idle = mk(), clip = mk();
    clip.hidden = true;
    if (r.poster) idle.poster = r.poster;
    idle.src = r.idle; idle.loop = true;
    let busy = false;

    const backToIdle = () => {
      idle.currentTime = 0; idle.hidden = false; clip.hidden = true;
      clip.pause(); if (!ctl.paused) idle.play().catch(() => {});
      busy = false;
    };
    const run = s => {
      if (busy) return; busy = true;
      clip.onplaying = () => { clip.hidden = false; idle.hidden = true; idle.pause(); };
      clip.onended = backToIdle;
      clip.src = s.clip; clip.play().catch(backToIdle);
    };

    const btns = (r.spots || []).map(s => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "rec-spot"; b.setAttribute("aria-label", s.label);
      b.style.cssText = `left:${s.x * 100}%;top:${s.y * 100}%;width:${s.w * 100}%;height:${s.h * 100}%`;
      if (ctl.demo) b.tabIndex = -1;
      b.addEventListener("click", e => { if (ctl.demo) return; e.stopPropagation(); if (!busy) sfx(s.sfx); run(s); });
      stage.append(b); return b;
    });

    idle.play().catch(() => {});

    // previews show a tap now and then, so people see the app answers
    if (ctl.demo && btns.length) {
      let i = 0;
      if (btns.length) ctl.iv(() => { if (busy) return; const k = i++ % btns.length; ctl.tap(btns[k], () => run(r.spots[k])); }, r.every || 6500);
    }
    // follow the controller's pause (off screen, tab hidden, modal open)
    let was = false;
    const watch = () => {
      const p = ctl.paused;
      if (p !== was) { was = p; const v = busy ? clip : idle; p ? v.pause() : v.play().catch(() => {}); }
      ctl.t(watch, 400);
    };
    watch();
    ctl.onStop = () => { idle.removeAttribute("src"); clip.removeAttribute("src"); idle.load(); clip.load(); };
  }

  window.MLABS_REC = { RECS, play };
})();
