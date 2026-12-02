"""Build Headroom.html from the source in src/.

Headroom ships as one offline HTML file, but the source lives in small files:

    src/shell.html     the page around the code, with @@CSS@@ and @@JS@@ where the code goes
    src/css/*.css      styles, joined in file-name order
    src/js/*.js        the script, joined in order of the leading number in each file name into one classic script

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
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def ordered(folder, ext):
    """Files sorted by their leading number (2 before 10), then by name."""
    def key(p):
        head = p.name.split("-", 1)[0]
        return (int(head) if head.isdigit() else 10**9, p.name)
    return sorted(folder.glob("*." + ext), key=key)


def build():
    shell = read(SRC / "shell.html")
    css = "".join(read(p) for p in ordered(SRC / "css", "css"))
    js = "".join(read(p) for p in ordered(SRC / "js", "js"))
    for name in ("CSS", "JS"):
        if shell.count("@@" + name + "@@") != 1:
            sys.exit("src/shell.html must contain @@" + name + "@@ exactly once")
    if "</style" in css.lower():
        sys.exit("a CSS file contains </style, which would end the page's styles early")
    if "</script" in js.lower():
        sys.exit("a JS file contains </script, which would end the page's script early")
    if "@@JS@@" in css or "@@CSS@@" in js:
        sys.exit("a source file contains a build marker (@@CSS@@ or @@JS@@)")
    i, j = shell.index("@@CSS@@"), shell.index("@@JS@@")
    if i > j:
        sys.exit("src/shell.html must have @@CSS@@ before @@JS@@")
    html = shell[:i] + css + shell[i + 7:j] + js + shell[j + 6:]
    return csp.stamp(html)


def main():
    html = build()
    if "--check" in sys.argv:
        ok = PAGE.exists() and read(PAGE) == html
        print("Headroom.html matches src/" if ok else "Headroom.html is out of date: run python3 tools/build.py")
        sys.exit(0 if ok else 1)
    with open(PAGE, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("Built Headroom.html:", len(html.encode("utf-8")), "bytes,", csp.script_hash(html))


if __name__ == "__main__":
    main()
