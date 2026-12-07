/* Real app recordings shown as if the app were running in the phone.
   Each entry: idle = a seamless loop of the app at rest; spots = tap areas
   (fractions of the screen) that play the real recorded response, then
   return to the idle loop. Every clip starts and ends on the idle frame,
   so the swap is invisible. An app with no entry keeps its drawn sim. */
(() => {
  const A = 1280 / 2856; // recorded on the Pixel 10 Pro virtual phone
  const spot = (label, clip, x, y, w, h) => ({ label, clip, x, y, w, h });
  const RECS = window.MLABS_RECS || {
    tremo: {
      idle: "rec/tremo/idle.mp4", tryText: "This is the real app. Tap a gesture or Test your shake.", poster: "rec/tremo/poster.jpg", aspect: A,
      spots: [
        spot("Open Chop chop", "rec/tremo/chop.mp4", .05, .484, .9, .067),
        spot("Open Flip to sleep", "rec/tremo/flip.mp4", .05, .643, .9, .067),
        spot("Open Test your shake", "rec/tremo/test.mp4", .05, .85, .9, .067),
      ],
    },
    kvitra: {
      idle: "rec/kvitra/idle.mp4", tryText: "This is the real app. Tap the invoice, Nauja sąskaita or Apžvalga.", poster: "rec/kvitra/poster.jpg", aspect: A,
      spots: [
        spot("Open invoice KV-0001", "rec/kvitra/invoice.mp4", .03, .287, .94, .081),
        spot("New invoice", "rec/kvitra/new.mp4", .56, .812, .4, .058),
        spot("Open overview", "rec/kvitra/stats.mp4", .6, .897, .2, .072),
      ],
    },
  };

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
      b.addEventListener("click", e => { if (ctl.demo) return; e.stopPropagation(); run(s); });
      stage.append(b); return b;
    });

    idle.play().catch(() => {});

    // previews show a tap now and then, so people see the app answers
    if (ctl.demo && btns.length) {
      let i = 0;
      ctl.iv(() => { if (busy) return; const k = i++ % btns.length; ctl.tap(btns[k], () => run(r.spots[k])); }, r.every || 6500);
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
