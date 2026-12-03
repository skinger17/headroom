"""Keeps the repository tidy. Run by the tests and on every push.

Checks that only expected files sit at the top level, that nothing unexpectedly large or
generated is committed, and that the built files match src/."""
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOP = {".editorconfig", ".gitattributes", ".github", ".gitignore", ".nojekyll", "CHANGELOG.md", "CITATION.cff",
       "CONTRIBUTING.md", "Headroom.html", "LICENSE", "README.md", "SECURITY.md", "docs", "index.html", "src", "tests", "tools"}
BIG = 600 * 1024          # bytes; only the built app may be larger
NEVER = (".env", ".pem", ".key", ".pyc", ".DS_Store", ".log", ".zip", ".mp4", ".xlsx", ".csv")


def main():
    files = subprocess.run(["git", "-C", str(ROOT), "ls-files"], capture_output=True, text=True, check=True).stdout.split()
    problems = []
    for top in sorted({f.split("/")[0] for f in files} - TOP):
        problems.append(f"unexpected top-level entry: {top} (add it to TOP in tools/repo_check.py if it belongs)")
    for f in files:
        p = ROOT / f
        if f.endswith(NEVER) or "/out/" in f or "__pycache__" in f:
            problems.append(f"shouldn't be committed: {f}")
        if p.exists() and p.stat().st_size > BIG and f != "Headroom.html":
            problems.append(f"large file ({p.stat().st_size // 1024} KB): {f}")
    if (ROOT / "Headroom.html").stat().st_size > 2 * 1024 * 1024:
        problems.append("Headroom.html is over 2 MB")
    built = subprocess.run([sys.executable, str(ROOT / "tools" / "build.py"), "--check"], capture_output=True, text=True)
    if built.returncode:
        problems.append(built.stdout.strip())
    print("\n".join(problems) if problems else "Repository layout is tidy.")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
