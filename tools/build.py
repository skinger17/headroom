"""Build Headroom.html from the source in src/.

Headroom ships as one offline HTML file, but the source lives in small files:

    src/shell.html     the page around the code, with @@CSS@@ and @@JS@@ where the code goes
    src/css/*.css      styles, joined in file-name order
    src/js/*.js        the script, joined in file-name order into one classic script

The JS files share one scope, exactly as before the split, so a file can use anything
defined in an earlier one. The numbers in the file names set the order.

    python3 tools/build.py          # write Headroom.html and update its CSP hash
    python3 tools/build.py --check  # exit 1 if Headroom.html doesn't match src/ (used by tests and CI)

Edit src/, never Headroom.html directly: the next build overwrites it.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
PAGE = ROOT / "Headroom.html"
sys.path.insert(0, str(ROOT / "tools"))
import csp  # noqa: E402


def read(p):
    return p.read_text(encoding="utf-8")


def build():
    shell = read(SRC / "shell.html")
    css = "".join(read(p) for p in sorted((SRC / "css").glob("*.css")))
    js = "".join(read(p) for p in sorted((SRC / "js").glob("*.js")))
    for name, part in (("CSS", css), ("JS", js)):
        if shell.count("@@" + name + "@@") != 1:
            sys.exit("src/shell.html must contain @@" + name + "@@ exactly once")
        if "</script" in part.lower() and name == "JS":
            sys.exit("a JS file contains </script, which would end the page's script early")
    html = shell.replace("@@CSS@@", css).replace("@@JS@@", js)
    return csp.stamp(html)


def main():
    html = build()
    if "--check" in sys.argv:
        ok = PAGE.exists() and read(PAGE) == html
        print("Headroom.html matches src/" if ok else "Headroom.html is out of date: run python3 tools/build.py")
        sys.exit(0 if ok else 1)
    PAGE.write_text(html, encoding="utf-8")
    print("Built Headroom.html:", len(html.encode("utf-8")), "bytes,", csp.script_hash(html))


if __name__ == "__main__":
    main()
