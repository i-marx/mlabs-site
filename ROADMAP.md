# mlabs.lt roadmap

Studio site for m.labs. Repo i-marx/mlabs-site (public), GitHub Pages from main, CNAME mlabs.lt. Built by the HQ chat. Autopilot: each round does the next open task, checks the page in a real browser at 1280 and 390 wide, pushes, updates this file and the dashboard row site-mlabs, then schedules the next round.

## Concept
A periodic table of m.labs apps. Black and white, Bricolage Grotesque, each app's own colour shows only when its element is opened. Hero: "m." over "labs", rings spread from the dot, taps drop coloured ripples. Each element opens a specimen panel with a small playable toy of the app. App data lives in apps.js.

## Done
- Dec 5, 14:00 (Marius: "this has to be a showcase of what m.labs can do"): websites join the table as elements 16 to 18, family Websites: gramcoin.io (live, Visit button, coin to flick: Gram / TON), pasistatyk.lt (not public yet, isometric house you drag to resize, area live, tap for a second storey), septikai.lt (not public yet, drag the tank on a plot, distances to house and well). When pasistatyk or septikai go public, set status live and url in apps.js.
- Dec 5, 13:55: the logo dot is a tap-tempo metronome (see Easter eggs).
- Dec 5, 12:00: share image og.png (1200x630) and og/twitter tags.
- Dec 5: v1 live on GitHub Pages: ripple hero, 15-element table, 15 toys (globe, launcher icons, text launcher, voice wave, shake light, teleprompter, focus lock, invoice x2, QR, metronome with sound, star sky, wind, scanner, debit/credit balance), rules section, footer with hello@mlabs.lt. Privacy pages for Siderel, Aerivo, Docra, Billeva at /<app>/privacy/.

## Waiting
- DNS records are in at Hostinger (Dec 5, 09:30: A @ to 185.199.108-111.153, CNAME www to i-marx.github.io; mail records kept). mlabs.lt itself is still "Registruojama" (registering) at Hostinger and NXDOMAIN at the .lt registry as of 12:00, so nothing resolves yet. Re-check each round; once it resolves, tick Enforce HTTPS.

## Direction (Marius, Dec 5)
No dashboard on the site at all. No plain utility tools (QR maker, scanner, weather, invoices, teleprompter): they don't fit visually. The site must feel like cutting-edge innovation, never a gimmick: future, design, function, aesthetics, graphics, out-of-the-box thinking, determination, fun, interest, mystery. Show that work never stops. Marius wants to see ideas before they go live: build each big piece as a preview first, republish the private preview artifact (slug ccfa616d-7ac8-427b-b411-f820a0175900, https://claude.ai/artifact/SK56kgcw6SH7Xfm13qjJfq) and wait for his OK before it goes to mlabs.lt.

## Easter eggs (Marius, Dec 5: "a ton of little fun easter eggs all over")
Rule: each egg is found, never explained on the page; quick to trigger, rewarding, never blocks reading. Keep a private list here so none repeat.
- Done: the logo dot is Tonaro. Tap it a few times and it ticks your rhythm for 15 s, rings leave the dot on every beat, and after it stops the background rings keep your pattern (pink ring marks the start of each bar).
- Ideas: type "terra" anywhere and the page spins into the globe; shake the phone and the screen lights up like Tremo; hold a finger down for 25 s and the page locks like Zenataro, with a countdown; the Konami code; console message for developers who open DevTools; the 404 page as its own little toy; the favicon dot blinks to the rhythm you set; a hidden 16th element.

## Next
0. Preview for Marius: (a) element 16, an unknown "?" square at the end of the table that hints at the next app and opens a small riddle; (b) the studio pulse, a live strip of what shipped this week drawn from the dashboard; (c) the page follows the real sun for the visitor's time zone (light at noon, deep night at night), Terra's idea applied to the whole site. Show all three as one private preview, then ship what he likes.

1. Once mlabs.lt resolves: tick Enforce HTTPS in GitHub Pages settings.
2. Privacy pages for every other app (sources found in Play Console: Zenataro, Qodra, Tonaro, Vocra, Tremo are Google Docs in Marius's Drive, m. and m- share a Drive PDF, Terra is i-marx.github.io/TerraLive/privacy.html; read them in Chrome, not by download) (Terra, m., m-, Tremo, Vocra, Zenataro, Kvitra, Qodra, Tonaro) ported from their Google Docs, with hello@mlabs.lt. Then product chats switch Play Console privacy URLs to mlabs.lt.
3. An app page per app at /<app>/ with the Play link.
4. Lithuanian version (/lt/), language switch in the corner.
5. Toy polish: sound for Vocra and Tonaro on mobile, haptics where the browser allows, a "shuffle" key that opens a random element.
6. Status from the dashboard: when an app goes live on Play, flip its status and add the Play link.
