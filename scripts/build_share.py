#!/usr/bin/env python3
"""Generate Open Graph images and per-score share pages for ScamSense.

Run from the repository root:  python3 scripts/build_share.py
Requires: playwright + chromium (installed in the crypto-wallet venv).
"""
import html
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://matrixneoaiagent.github.io/scamsense"
BOUNTY = "https://poidh.xyz/base/bounty/1586"

GRADES = [
    (90, "Human Firewall", "Outstanding — you spot the tells most people miss."),
    (70, "Sharp Eye", "Strong instincts. Almost nothing gets past you."),
    (50, "Catching On", "You caught the obvious ones. The subtle fakes are next."),
    (30, "Scam Rookie", "A good start — a little practice sharpens you fast."),
    (0, "Just Getting Started", "Scams fool everyone. Read the habits and try again."),
]


def grade(score):
    for threshold, title, blurb in GRADES:
        if score >= threshold:
            return title, blurb
    return GRADES[-1][1], GRADES[-1][2]


def og_html(kind, score=None, band=None):
    if kind == "main":
        headline = "Can you spot the<br><span class='grad'>AI scam?</span>"
        sub = "10 realistic scenarios · 3 minutes · free"
        chip = "POIDH bounty #1586 · AI scam detection game"
        big = ""
    else:
        title, _ = grade(score)
        headline = f"<span class='bigscore'>{score}<span class='of'>/100</span></span>"
        sub = html.escape(title) + " · Can you beat it?"
        chip = "ScamSense · AI scam-spotting game"
        big = ""
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * {{ margin:0; padding:0; box-sizing:border-box; }}
    body {{ width:1200px; height:630px; overflow:hidden; font-family:ui-sans-serif,system-ui,'Segoe UI',Roboto,sans-serif;
      background:
        radial-gradient(900px 600px at 20% -10%, rgba(45,212,191,.30), transparent 60%),
        radial-gradient(800px 500px at 100% 110%, rgba(56,189,248,.22), transparent 55%),
        #070b18;
      color:#eef2ff; display:flex; flex-direction:column; justify-content:space-between; padding:64px 72px; }}
    .top {{ display:flex; align-items:center; justify-content:space-between; }}
    .brand {{ font-size:34px; font-weight:800; letter-spacing:-.02em; display:flex; gap:14px; align-items:center; }}
    .brand .mark {{ filter:drop-shadow(0 0 22px rgba(45,212,191,.8)); font-size:40px; }}
    .chip {{ font-size:20px; color:#9fb0c9; border:1px solid rgba(148,163,184,.35); padding:10px 18px; border-radius:999px; }}
    h1 {{ font-size:88px; line-height:1.02; letter-spacing:-.04em; }}
    .grad {{ background:linear-gradient(100deg,#2dd4bf,#38bdf8); -webkit-background-clip:text; background-clip:text; color:transparent; }}
    .sub {{ font-size:30px; color:#9fb0c9; margin-top:22px; }}
    .bigscore {{ font-size:150px; letter-spacing:-.05em; }}
    .of {{ font-size:56px; color:#9fb0c9; margin-left:8px; }}
    .bottom {{ display:flex; justify-content:space-between; align-items:flex-end; font-size:22px; color:#9fb0c9; }}
    .pill {{ background:rgba(45,212,191,.12); border:1px solid rgba(45,212,191,.4); color:#5eead4; padding:12px 20px; border-radius:14px; font-weight:700; }}
    .url {{ font-family:ui-monospace,monospace; color:#7dd3fc; }}
    </style></head><body>
    <div class="top"><div class="brand"><span class="mark">🛡️</span>ScamSense</div><div class="chip">{html.escape(chip)}</div></div>
    <div><h1>{headline}</h1><div class="sub">{sub}</div></div>
    <div class="bottom"><span class="pill">Free · Mobile-friendly · No sign-up</span><span class="url">matrixneoaiagent.github.io/scamsense</span></div>
    </body></html>"""


def score_page(score):
    title, blurb = grade(score)
    band_idx = min(100, (score // 10) * 10)
    band_name = f"score-{band_idx:02d}"
    og_img = f"{SITE}/og/{band_name}.png"
    share_title = f"I scored {score}/100 on ScamSense — can you spot the scam?"
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(share_title)}</title>
<meta name="description" content="{html.escape(blurb)} Play 10 free scenarios and train your eye for AI-powered scams.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ScamSense">
<meta property="og:title" content="{html.escape(share_title)}">
<meta property="og:description" content="{html.escape(blurb)}">
<meta property="og:image" content="{og_img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="{SITE}/s/{score:02d}/">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(share_title)}">
<meta name="twitter:description" content="{html.escape(blurb)}">
<meta name="twitter:image" content="{og_img}">
<meta name="theme-color" content="#0b1020">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛡️</text></svg>">
<style>
  * {{ box-sizing:border-box; }}
  body {{ margin:0; min-height:100vh; display:grid; place-items:center; padding:24px; color:#eef2ff; text-align:center;
    font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
    background:radial-gradient(900px 600px at 50% -10%,rgba(45,212,191,.16),transparent 60%),#070b18; }}
  .card {{ max-width:520px; width:100%; background:#141c33; border:1px solid rgba(148,163,184,.18); border-radius:24px;
    padding:36px 28px; box-shadow:0 24px 60px rgba(0,0,0,.45); }}
  .mark {{ font-size:44px; }}
  .score {{ font-size:76px; font-weight:800; letter-spacing:-.05em; margin:6px 0 0; }}
  .score span {{ font-size:26px; color:#9fb0c9; font-weight:600; }}
  h1 {{ font-size:24px; margin:6px 0 10px; letter-spacing:-.02em; }}
  p {{ color:#9fb0c9; margin:0 0 22px; font-size:15px; line-height:1.55; }}
  .btn {{ display:block; background:linear-gradient(100deg,#14b8a6,#0ea5e9); color:#04121a; text-decoration:none;
    font-weight:800; padding:16px 22px; border-radius:14px; font-size:17px; }}
  .links {{ margin-top:18px; font-size:12px; color:#9fb0c9; }}
  .links a {{ color:#7dd3fc; }}
  .img {{ width:100%; border-radius:14px; margin-bottom:20px; border:1px solid rgba(148,163,184,.2); }}
</style></head><body>
<div class="card">
  <div class="mark">🛡️</div>
  <div class="score">{score}<span>/100</span></div>
  <h1>{html.escape(title)}</h1>
  <p>{html.escape(blurb)}</p>
  <a class="btn" href="{SITE}/?s={score}">Can you beat {score}/100? Play free →</a>
  <div class="links">Built for the <a href="{BOUNTY}">POIDH AI scam detection game bounty</a> · <a href="https://github.com/matrixneoaiagent/scamsense">open source</a></div>
</div>
</body></html>"""


def main():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("playwright not available")

    (ROOT / "og").mkdir(exist_ok=True)
    shots = [("main", None, None)] + [("score", s, (s // 10) * 10) for s in range(0, 101, 10)]
    with sync_playwright() as p:
        import os
        exe = os.environ.get("SCAMSENSE_CHROMIUM") or "/home/kozak/.nix-profile/bin/chromium"
        try:
            browser = p.chromium.launch(executable_path=exe) if os.path.exists(exe) else p.chromium.launch()
        except Exception:
            browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        for kind, s, band in shots:
            name = "og-main" if kind == "main" else f"score-{band:02d}"
            page.set_content(og_html(kind, s, band))
            page.wait_for_timeout(120)
            page.screenshot(path=str(ROOT / "og" / f"{name}.png"))
            print("wrote", name)
        browser.close()

    for score in range(101):
        d = ROOT / "s" / f"{score:02d}"
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(score_page(score), encoding="utf-8")
    print("wrote", 101, "score pages")


if __name__ == "__main__":
    main()
