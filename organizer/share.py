"""Save pages to read as files that stand on their own.

A file is not encrypted. The person sends it to whom they like, and nothing here sends anything."""
import re

from . import place
from .problem import Problem


def _write(name, page):
    if not isinstance(page, str) or not page.startswith("<!doctype html>"):
        raise Problem("The page could not be made.")
    target = place.folder() / "shared" / (name + ".html")
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    temp = target.with_suffix(".tmp")
    temp.write_text(page, encoding="utf-8")
    temp.replace(target)
    return target


def save(name, page):
    if not isinstance(name, str):
        raise Problem("The page could not be made.")
    name = " ".join(re.sub(r'[\x00-\x1f\x7f/\\:*?"<>|]', " ", name).split()).strip(". ")[:90]
    return _write(name or "Paraplui", page)


def keep_preview(page):
    _write("preview", page)


def preview():
    return (place.folder() / "shared" / "preview.html").read_bytes()
