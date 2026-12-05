# mlabs.lt roadmap

Studio site for m.labs. Repo i-marx/mlabs-site (public), GitHub Pages from main, CNAME mlabs.lt. Built by the HQ chat. Autopilot: each round does the next open task, checks the page in a real browser at 1280 and 390 wide, pushes, updates this file and the dashboard row site-mlabs, then schedules the next round.

## Concept
A periodic table of m.labs apps. Black and white, Bricolage Grotesque, each app's own colour shows only when its element is opened. Hero: "m." over "labs", rings spread from the dot, taps drop coloured ripples. Each element opens a specimen panel with a small playable toy of the app. App data lives in apps.js.

## Done
- Dec 5: v1 live on GitHub Pages: ripple hero, 15-element table, 15 toys (globe, launcher icons, text launcher, voice wave, shake light, teleprompter, focus lock, invoice x2, QR, metronome with sound, star sky, wind, scanner, debit/credit balance), rules section, footer with hello@mlabs.lt. Privacy pages for Siderel, Aerivo, Docra, Billeva at /<app>/privacy/.

## Needs Marius
- Hostinger login so Claude can add the DNS records (A 185.199.108.153, .109, .110, .111 for @, CNAME www to i-marx.github.io). Until then mlabs.lt does not point at the site.

## Next
1. DNS live, then tick Enforce HTTPS in GitHub Pages settings.
2. Privacy pages for every other app (Terra, m., m-, Tremo, Vocra, Zenataro, Kvitra, Qodra, Tonaro) ported from their Google Docs, with hello@mlabs.lt. Then product chats switch Play Console privacy URLs to mlabs.lt.
3. Share image (og:image 1200x630) and an app page per app at /<app>/ with the Play link.
4. Lithuanian version (/lt/), language switch in the corner.
5. Toy polish: sound for Vocra and Tonaro on mobile, haptics where the browser allows, a "shuffle" key that opens a random element.
6. Status from the dashboard: when an app goes live on Play, flip its status and add the Play link.
