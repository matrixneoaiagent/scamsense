#!/usr/bin/env python3
"""Capture a screenshot of a local or deployed page (used for the POIDH claim image).

Usage: python3 scripts/screenshot.py --url http://127.0.0.1:8080/?shot=voice-grandchild --out shot.png
"""
import argparse
import os

from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--out", default="shot.png")
    ap.add_argument("--width", type=int, default=1200)
    ap.add_argument("--height", type=int, default=820)
    ap.add_argument("--scale", type=float, default=2.0)
    ap.add_argument("--wait", type=int, default=900)
    ap.add_argument("--full", action="store_true")
    a = ap.parse_args()

    exe = os.environ.get("SCAMSENSE_CHROMIUM") or "/home/kozak/.nix-profile/bin/chromium"
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=exe) if os.path.exists(exe) else p.chromium.launch()
        page = browser.new_page(viewport={"width": a.width, "height": a.height}, device_scale_factor=a.scale)
        page.goto(a.url, wait_until="networkidle")
        page.wait_for_timeout(a.wait)
        page.screenshot(path=a.out, full_page=a.full)
        browser.close()
    print("wrote", a.out)


if __name__ == "__main__":
    main()
