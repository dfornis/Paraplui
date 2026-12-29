"""Makes the preview for the web in dist/preview: the interface as it is, opened on the example plan, without a server.

Run it with python3 preview/build.py. It is put on the web by .github/workflows/preview.yml."""
from pathlib import Path
import shutil

HERE = Path(__file__).resolve().parent
APP = HERE.parent
OUT = APP / "dist" / "preview"
ADDRESS = "https://dfornis.github.io/Paraplui/"
TITLE = "Paraplui, a planner for PhD students"
ABOUT = "Articles, tasks, conferences and grants on one timeline. Click around in a made-up plan."
HEAD = f"""<title>{TITLE}</title>
<meta name="description" content="{ABOUT}">
<meta name="theme-color" content="#f5f0e8">
<link rel="canonical" href="{ADDRESS}">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
<meta property="og:type" content="website">
<meta property="og:url" content="{ADDRESS}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{ABOUT}">
<meta property="og:image" content="{ADDRESS}card.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto:300,400&display=swap">"""
# The banner of the website that the preview is a part of, with the same links. It has to follow https://dfornis.github.io by hand.
SITE = """<header id="site"><div><a class="who" href="/">David Fornborg</a>
<button type="button" aria-expanded="false" aria-controls="sitemenu" aria-label="Menu"><i></i><i></i><i></i></button>
<nav id="sitemenu" aria-label="Website"><a href="/">About</a><a href="/publications/">Publications</a><a href="/projects/" class="on">Projects</a><a href="/blog/">Blog</a></nav></div></header>"""


def put(page, old, new):
    if page.count(old) != 1:
        raise SystemExit(f"index.html does not have {old} in one place any longer. Change preview/build.py.")
    return page.replace(old, new)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(APP / "web", OUT, ignore=shutil.ignore_patterns(".*"))
    for name in ("preview.css", "preview.js", "card.png"):
        shutil.copy(HERE / name, OUT)
    shutil.copy(APP / "docs" / "icon.png", OUT)
    page = (OUT / "index.html").read_text(encoding="utf-8")
    page = put(page, "<title>Paraplui</title>", HEAD)
    page = put(page, '<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="preview.css">')
    page = put(page, '<div id="topbar"></div>', SITE + '\n<div id="about"></div>\n<div id="topbar"></div>')
    page = put(page, '<script src="start.js"></script>', '<script src="preview.js"></script>\n<script src="start.js"></script>')
    (OUT / "index.html").write_text(page, encoding="utf-8")
    print(f"Done: {OUT.relative_to(APP)}")


if __name__ == "__main__":
    main()
