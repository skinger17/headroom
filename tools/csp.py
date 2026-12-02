"""Update (or check) the Content-Security-Policy in Headroom.html.

The page allows exactly one script: its own, identified by a SHA-256 hash.
tools/build.py stamps the hash on every build. This script is kept for checking:

    python3 tools/csp.py          # rewrite the hash in place
    python3 tools/csp.py --check  # exit 1 if the hash is out of date (used by the tests)
"""
import base64, hashlib, pathlib, re, sys

PAGE = pathlib.Path(__file__).resolve().parent.parent / "Headroom.html"
POLICY = ("default-src 'none'; script-src '{h}'; style-src 'unsafe-inline'; img-src data: blob:; "
          "connect-src 'none'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
META = re.compile(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">')

def script_hash(html):
    start = html.index("<script>") + len("<script>")
    end = html.index("</script>", start)
    return "sha256-" + base64.b64encode(hashlib.sha256(html[start:end].encode("utf-8")).digest()).decode()

def stamp(html):
    """Return html with its own CSP meta tag set to the current script hash."""
    tag = '<meta http-equiv="Content-Security-Policy" content="' + POLICY.format(h=script_hash(html)) + '">'
    # only the page's own <head>: the script also builds a report page with its own policy
    cut = html.index("<script>")
    head, rest = html[:cut], html[cut:]
    head = META.sub(tag, head, count=1) if META.search(head) else head.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + tag, 1)
    return head + rest


def main():
    html = PAGE.read_text(encoding="utf-8")
    if "--check" in sys.argv:
        ok = stamp(html) == html
        print("CSP hash is up to date" if ok else "CSP hash is out of date: run python3 tools/build.py")
        sys.exit(0 if ok else 1)
    PAGE.write_text(stamp(html), encoding="utf-8")
    print("CSP updated:", script_hash(html))

if __name__ == "__main__":
    main()
