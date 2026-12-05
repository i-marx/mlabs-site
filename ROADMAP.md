# mlabs.lt roadmap

Studio site for m.labs. Repo i-marx/mlabs-site (public), GitHub Pages from main, CNAME mlabs.lt. Built by the HQ chat. Autopilot: each round does the next open task, checks the page in a real browser at 1280 and 390 wide, pushes, updates this file and the dashboard row site-mlabs, then schedules the next round.

## Concept
A periodic table of m.labs apps. Black and white, Bricolage Grotesque, each app's own colour shows only when its element is opened. Hero: "m." over "labs", rings spread from the dot, taps drop coloured ripples. Each element opens a specimen panel with a small playable toy of the app. App data lives in apps.js.

## Done
- Dec 5, 12:00: share image og.png (1200x630) and og/twitter tags.
- Dec 5: v1 live on GitHub Pages: ripple hero, 15-element table, 15 toys (globe, launcher icons, text launcher, voice wave, shake light, teleprompter, focus lock, invoice x2, QR, metronome with sound, star sky, wind, scanner, debit/credit balance), rules section, footer with hello@mlabs.lt. Privacy pages for Siderel, Aerivo, Docra, Billeva at /<app>/privacy/.

## Waiting
- DNS records are in at Hostinger (Dec 5, 09:30: A @ to 185.199.108-111.153, CNAME www to i-marx.github.io; mail records kept). mlabs.lt itself is still "Registruojama" (registering) at Hostinger and NXDOMAIN at the .lt registry as of 12:00, so nothing resolves yet. Re-check each round; once it resolves, tick Enforce HTTPS.

## Direction (Marius, Dec 5 13:40)
The site should be the most inventive thing m.labs makes: full of real tools and surprises, showing what a website can do. Rule: every tool runs in the browser (nothing uploaded, same promise as the apps) and ends in a link to the matching app. Dashboard: mlabs.lt/hq opens the private Claude dashboard (done Dec 5); the data never goes on the public site.

## Next
0. The Lab: free in-browser versions of each app at /<app>/ (QR maker, online metronome and tuner with the mic, teleprompter, invoice maker with VIES check, "can I fly today", "tonight's sky", PDF scanner with the camera, focus timer). One per round, Qodra and Tonaro first (biggest search demand). Each page: the tool, short how-to, "get the app" link, its own share image.
0b. Keyboard mode: type anywhere on the home page and it works like m-, a text launcher that jumps to apps and tools.
0c. Lab notes: /notes, an auto-built changelog of what the studio shipped (from the dashboard), so the site is alive every week.
1. Once mlabs.lt resolves: tick Enforce HTTPS in GitHub Pages settings.
2. Privacy pages for every other app (sources found in Play Console: Zenataro, Qodra, Tonaro, Vocra, Tremo are Google Docs in Marius's Drive, m. and m- share a Drive PDF, Terra is i-marx.github.io/TerraLive/privacy.html; read them in Chrome, not by download) (Terra, m., m-, Tremo, Vocra, Zenataro, Kvitra, Qodra, Tonaro) ported from their Google Docs, with hello@mlabs.lt. Then product chats switch Play Console privacy URLs to mlabs.lt.
3. An app page per app at /<app>/ with the Play link.
4. Lithuanian version (/lt/), language switch in the corner.
5. Toy polish: sound for Vocra and Tonaro on mobile, haptics where the browser allows, a "shuffle" key that opens a random element.
6. Status from the dashboard: when an app goes live on Play, flip its status and add the Play link.
