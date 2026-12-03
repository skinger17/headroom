"""Shared settings for the deep tests: where the page is, which browser, where results go.
Set CHROME=/path/to/chrome to use an installed Chrome; otherwise Playwright's own Chromium is used."""
import os, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE_FILE = ROOT / "Headroom.html"
PAGE = PAGE_FILE.as_uri()
OUT = pathlib.Path(__file__).resolve().parent / "out"
OUT.mkdir(exist_ok=True)
LAUNCH = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
