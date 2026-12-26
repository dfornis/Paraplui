"""Where things are. All that is personal lies in one folder inside the app, which Git leaves alone."""
import os
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
PLAN = "my-plan"

ABOUT = """# About me

The agent keeps what you tell it about yourself here, so that it only has to ask once.

- Field and research area:
- University, department and country:
- PhD student or postdoc since, and planned end:
- Funding, and what it covers:
- Where I can imagine travelling:
- Languages I write in:

## How I want texts to be written

## Where my manuscripts are

## Last round
"""


def database():
    """PHD_DB points at one file, such as a backup to look into."""
    single = os.environ.get("PHD_DB")
    return Path(single).expanduser().absolute() if single else folder() / "plan.sqlite3"


def folder():
    single = os.environ.get("PHD_DB")
    if single:
        return Path(single).expanduser().absolute().parent
    return Path(os.environ.get("PHD_PLAN") or APP / PLAN).expanduser().absolute()


def documents():
    return folder() / "documents"


def short(path):
    """A path the way people write it, with ~ for the home folder. Windows has no such sign."""
    if os.name == "nt":
        return str(path)
    try:
        return "~/" + Path(path).relative_to(Path.home()).as_posix()
    except ValueError:
        return str(path)


def prepare():
    """Make the folder of the plan ready. What the person wrote is never touched."""
    if os.environ.get("PHD_DB"):
        return
    folder().mkdir(mode=0o700, parents=True, exist_ok=True)
    documents().mkdir(exist_ok=True)
    if not (folder() / "about-me.md").exists():
        (folder() / "about-me.md").write_text(ABOUT, encoding="utf-8")
