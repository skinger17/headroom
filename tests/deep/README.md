# Deep tests

Slower checks run before a release, on top of `tests/test_app.py`. Each is a standalone Playwright script that opens `Headroom.html`. Run them all with `python3 tests/deep/run_all.py` (add `--quick` for fewer random programs). Set `CHROME=/path/to/chrome` to use an installed Chrome.

| Script | What it checks |
|---|---|
| `fuzz.py [N]` | N random programs with odd and hostile values, loaded through the same validation as a file, then every tab and the report: no errors, no NaN or "undefined", no script injection, no names when names are hidden |
| `imports.py` | 19 messy exports: CSV quoting, semicolons, BOM, Excel dates, labels, missing columns, 5,000 rows |
| `upgrade.py` | data saved by 2.8.0 to 2.10.1 opens with nothing lost, by backup and by browser storage |
| `rollback.py` | data saved by this build still opens in 2.10.1 |
| `scale.py` | 20 teams, 238 people: render time per tab, report time, no network requests, no security-policy violations |
| `visual.py`, `contrast.py` | light, dark and phone widths: labels, sideways scrolling, keyboard focus, WCAG text contrast |
| `tabs.py` | two tabs editing at once keep both changes |
| `empty.py` | a brand-new empty start renders every view |

Results and screenshots go to `tests/deep/out/`, which isn't committed.
