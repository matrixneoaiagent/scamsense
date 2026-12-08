# ScamSense 🛡️

A free, mobile-friendly browser game that trains people to spot modern scams — including AI-powered deception like voice-clone calls, deepfake interviews, and hyper-realistic phishing.

Built for the [POIDH “Build the best AI scam detection game” bounty](https://poidh.xyz/base/bounty/1586).

**Play:** https://matrixneoaiagent.github.io/scamsense/

![ScamSense gameplay screenshot](assets/screenshot.png)

## Why

AI has made fake messages, fake voices and fake profiles cheap to produce and hard to tell apart from the real thing. The strongest defence for everyday people is a trained eye and the habit of slowing down. ScamSense turns that training into a three-minute game you could genuinely send to a parent or grandparent.

## What it does

- **10 scenarios per run**, drawn from a pool of 18 covering SMS, email, social posts, phone calls, websites and DMs.
- **Realistic, modern threats**: voice-clone “grandchild in trouble” calls, AI-written spear phishing, fake bank fraud alerts, marketplace overpayment, QR-code parking tickets, pig-butchering investment pitches, fake job offers, tech-support popups and more.
- **A mix of scams and safe messages**, so players learn to tell the difference instead of tapping “scam” every time.
- **Instant teaching**: after each answer, the exact warning-sign phrases are highlighted with a plain-language explanation and a concrete safe action.
- **Score out of 100, streak tracking, and grades** from *Just Getting Started* to *Human Firewall*.
- **Shareable results**: native share sheet on mobile, copy-link fallback, and a dedicated page for every score (`/s/87/`) with score-specific Open Graph metadata and images.
- **Bounty-compliant presentation**: references the POIDH bounty on the site, and every scenario is clearly fictional.

No accounts, no cookies, no analytics, no data collection. Scenarios are loaded from a local JSON file; nothing is ever sent to a server.

## Tech

Plain HTML, CSS and JavaScript. No build step, no framework, no dependencies at runtime. Deployed with GitHub Pages.

```
index.html              game shell
styles.css              mobile-first styles
app.js                  game logic, scoring, share flow
data/scenarios.json     18 educational scenarios
og/                     Open Graph images (generated)
s/<score>/index.html    per-score share pages (generated)
scripts/build_share.py  regenerates OG images + share pages
```

## Run locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

(Use a local server rather than opening the file directly, because the game fetches `data/scenarios.json`.)

## Regenerate share assets

```bash
python3 scripts/build_share.py
```

Requires Python 3 and Playwright with Chromium.

## Safety and ethics

All brands, people, phone numbers, domains and messages in the scenarios are invented. Nothing links to a real phishing page, and the game never asks for personal information. The goal is education, not simulated victimisation.

## License

MIT — see [LICENSE](LICENSE).
