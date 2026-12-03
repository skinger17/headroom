# Tests

Run `python3 tools/build.py` after any change in `src/`, then run both before sending a pull request.

```
node tests/merge.test.js     # three-way merge used by team sharing
python tests/test_app.py     # browser tests: tabs, import, tampered backups, updates, two-browser sharing
```

The browser tests need Playwright (`pip install playwright` and `python -m playwright install chromium`). Set `CHROME=/path/to/chrome` to use an installed Chrome instead.

Add a test for every bug you fix. Anything that touches sharing, `clean()` or `merge3()` needs one.

Before a release, also run the slower checks in `deep/` (random data, messy imports, upgrades, scale, layout and contrast):

```
python3 tests/deep/run_all.py --quick
```

`deep/README.md` lists what each one checks. `tools/repo_check.py` keeps the repository tidy and runs with the browser tests.
