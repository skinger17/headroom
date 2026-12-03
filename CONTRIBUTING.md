# Contributing to Headroom

Issues and pull requests are welcome. Headroom is used with real teams, so one rule comes first: **never put real team data in an issue, a pull request, a test or a screenshot.** No real names, leave, exports or company names. Use the sample data (Settings → Load sample data) or made-up names.

## How the repository is laid out

```
Headroom.html        the app: one offline file, built from src/ (don't edit it by hand)
index.html           sends the live demo's old address to Headroom.html
CHANGELOG.md         built from the release notes in src/js/01-core.js
src/
  shell.html         the page around the code, with @@CSS@@ and @@JS@@ where it goes
  css/               styles, joined in number order
  js/                the script, joined in number order into one classic script
tools/
  build.py           builds Headroom.html (and its security-policy hash) and CHANGELOG.md
  csp.py             works out and checks the security-policy hash
tests/
  test_app.py        browser tests (Playwright)
  merge.test.js      three-way merge used by team sharing
  deep/              slower checks run before each release
docs/                guide, security fact sheet, code review, images
.github/             checks that run on every push, issue and pull request templates
```

The JS files share one scope, so a file can use anything defined in an earlier one. The number at the start of each file name sets the order. The map at the top of `src/js/01-core.js` says what each file holds.

## Making a change

1. Edit files in `src/`.
2. Run `python3 tools/build.py`. It uses only Python's standard library.
3. Run the tests:
   ```
   node tests/merge.test.js
   python3 tests/test_app.py
   ```
   The browser tests need Playwright (`pip install playwright`, then `python -m playwright install chromium`), or set `CHROME=/path/to/chrome`.
4. Add a test for every bug you fix. Anything that touches sharing, `clean*()` or `merge3()` needs one.
5. Commit `src/` together with the rebuilt `Headroom.html` and `CHANGELOG.md`. The checks fail if they don't match.

## Rules the code follows

- No network calls, no outside scripts, fonts or images. Everything the app needs is in the one file.
- Every value shown on the page goes through `esc()`.
- Everything loaded from storage, a file or a backup goes through the `clean*()` functions first.
- Maps keyed by text someone typed use `Object.create(null)`, so a name such as "constructor" can't break them.
- Points are never compared across teams; leadership views use percentages.

## Releases

Releases are made by the maintainer. Before one: bump `VERSION` and add notes to `CHANGES` in `src/js/01-core.js`, update `version` in `CITATION.cff`, run `python3 tools/build.py`, the tests above and `python3 tests/deep/run_all.py`. The release attaches `Headroom.html` and `SHA256SUMS.txt`.
