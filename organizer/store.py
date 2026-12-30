"""Shared, versioned data store for the local web app and the command line."""
from calendar import monthrange
from contextlib import closing, contextmanager
import copy
from datetime import date, datetime
import json
import math
import os
from pathlib import Path
import re
import shutil
import sqlite3
from urllib.parse import urlsplit
from uuid import uuid4

from . import changes, place
from .problem import Problem

# The layout of the records. A change that older plans have to follow raises the number
# and adds a function to CHANGES in changes.py.
LAYOUT = 3
CHANGES = changes.CHANGES
KINDS = ("article", "conference", "grant", "school", "task", "resource")
DATES = ("opens", "due", "decision", "start", "end")
TEXT = set(DATES) | {
    "id", "kind", "title", "status", "priority", "description", "next", "strategy",
    "notes", "country", "certainty", "url", "summary", "root", "path", "manuscript",
    "question", "stage", "paper", "series", "coauthors", "discuss", "since", "after", "outcome",
}
FIELDS = TEXT | {"version", "articles", "related", "shared", "position", "overview", "hidden", "pinned", "removed",
                 "journals", "month", "waiting", "deadline", "onpage", "signs", "proposed"}
# What the LLM can suggest another value for. The person approves each one in the app.
PROPOSABLE = {"title", "status", "stage", "description", "notes", "coauthors", "journals", "url", "country", "certainty",
              "month", *DATES}
STAGES = ("idea", "in-progress", "with-journal", "accepted", "published")
JOURNAL = ("considered", "submitted", "revision", "accepted", "published", "rejected")
TASK = ("todo", "half-done", "done")
APPLICATION = ("undecided", "interested", "to-apply", "to-attend", "applied", "accepted", "granted", "rejected", "declined")
OPPORTUNITIES = ("conference", "grant", "school")
COMMON = "common"


class Conflict(Problem):
    """The client has an outdated copy of this record."""


@contextmanager
def _db(write=False):
    path = place.database()
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    fresh = not path.exists()
    with closing(sqlite3.connect(path, timeout=10)) as db, db:
        # An edit is one read/check/append transaction. Acquire the write lock
        # before comparing versions so two clients cannot both pass the check.
        if write:
            db.execute("BEGIN IMMEDIATE")
        db.execute("""
            CREATE TABLE IF NOT EXISTS revisions (
                id TEXT NOT NULL, version INTEGER NOT NULL,
                actor TEXT NOT NULL, recorded TEXT DEFAULT CURRENT_TIMESTAMP,
                body TEXT NOT NULL, PRIMARY KEY (id, version)
            )""")
        if fresh:
            db.execute(f"PRAGMA user_version = {LAYOUT}")
        elif _layout(db) > LAYOUT:
            raise Problem("The plan was saved by a newer version of the app. Update the app and try again.")
        yield db


def _layout(db):
    # Plans from before the number was introduced have the first layout.
    return db.execute("PRAGMA user_version").fetchone()[0] or 1


def _all(db):
    # Keep the original import order even when applying edits.
    rows = db.execute("""
        SELECT r.id, r.body FROM revisions r
        JOIN (SELECT id, max(version) AS version, min(rowid) AS position
              FROM revisions GROUP BY id) latest USING (id, version)
        ORDER BY latest.position""")
    return {key: json.loads(body) for key, body in rows}


def state():
    if not place.database().exists():
        return []
    with _db() as db:
        items = _all(db)
        for item in items.values():
            if item.get("waiting") and not item.get("since"):
                item["since"] = _since(db, item["id"])
        return list(items.values())


def _since(db, key):
    """The day a task began to wait, for those that were marked before the day was kept."""
    day = ""
    for stamp, body in db.execute("SELECT recorded, body FROM revisions WHERE id=? ORDER BY version", (key,)):
        day = (day or stamp[:10]) if json.loads(body).get("waiting") else ""
    return day


def history(key):
    if not place.database().exists():
        return []
    with _db() as db:
        return [{"actor": actor, "recorded": stamp.replace(" ", "T") + "Z",
                 "record": json.loads(body)}
                for actor, stamp, body in db.execute(
                    "SELECT actor, recorded, body FROM revisions WHERE id=? ORDER BY version",
                    (key,))]


AGENT = "cli"  # who saved it, when it was done from the command line


def latest(actor=AGENT):
    """The number of the last thing that was saved from the command line."""
    if not place.database().exists():
        return 0
    with _db() as db:
        return db.execute("SELECT max(rowid) FROM revisions WHERE actor=?", (actor,)).fetchone()[0] or 0


def news(after=0, since="", actor=AGENT):
    """What has been added and changed, one entry for each record, as it was before and as it became.
    Everyone counts when actor is empty."""
    if not place.database().exists():
        return []
    with _db() as db:
        rows = db.execute("SELECT rowid, id, actor, recorded, body FROM revisions ORDER BY rowid").fetchall()
    known, found = {}, {}
    for number, key, who, stamp, body in rows:
        record, before = json.loads(body), known.get(key)
        known[key] = record
        # A change of the layout is not something that anyone did to the plan.
        if number <= after or stamp[:10] < since or who in ("import", "upgrade") or (actor and who != actor):
            continue
        entry = found.setdefault(key, {"id": key, "kind": record["kind"], "added": before is None, "changed": {}})
        entry.update(title=record["title"], recorded=stamp.replace(" ", "T") + "Z", by="llm" if who == AGENT else "person")
        for field in (record.keys() | (before or {}).keys()) - {"id", "kind", "version", "position", "proposed"}:
            old, new = (before or {}).get(field) or "", record.get(field) or ""
            if old != new:
                first = entry["changed"].get(field, [old])[0]
                entry["changed"][field] = [first, new]
    for entry in found.values():
        entry["changed"] = {} if entry["added"] else {k: v for k, v in entry["changed"].items() if v[0] != v[1]}
    return [entry for entry in found.values() if entry["added"] or entry["changed"]]


def _check_url(url):
    if not url:
        return
    parsed = urlsplit(url)
    if (parsed.scheme not in ("http", "https") or not parsed.hostname
            or parsed.username is not None or re.search(r"[\\\s\x00-\x1f]", url)):
        raise Problem("Use a valid web address with http or https.")
    # Accessing port also validates its syntax and range.
    _ = parsed.port


def _check_date(value, field):
    if not value:
        return
    try:
        if date.fromisoformat(value).isoformat() != value:
            raise ValueError
    except ValueError:
        raise Problem("Invalid date in {0}. Use YYYY-MM-DD.", field) from None


def _validate(item, kinds):
    unknown = item.keys() - FIELDS
    if unknown:
        raise Problem("Unknown fields: {0}", ", ".join(sorted(unknown)))
    for field in TEXT & item.keys():
        if not isinstance(item[field], str) or "\0" in item[field]:
            raise Problem("Invalid text in {0}.", field)
    if item.get("kind") not in KINDS or not item.get("title", "").strip():
        raise Problem("The record needs a valid kind and a title.")
    for field in ("shared", "hidden", "pinned", "removed", "overview", "month", "waiting", "deadline", "onpage"):
        if field in item and not isinstance(item[field], bool):
            raise Problem("{0} must be true or false.", field)
    if item.get("stage") and (item["kind"] != "article" or item["stage"] not in STAGES):
        raise Problem("Choose a stage: {0}.", ", ".join(STAGES))
    for field, kind in (("month", "task"), ("waiting", "task"), ("deadline", "task"), ("since", "task"), ("after", "task"), ("outcome", "task"), ("onpage", "article"), ("coauthors", "article"), ("discuss", "article")):
        if item.get(field) and item["kind"] != kind:
            raise Problem("{0} belongs to another kind of record.", field)
    # Which of its days stand in the landscape over the plan, where something else has been chosen than what is there by itself.
    # For an article it is about the last day of a revision.
    if "signs" in item:
        days = {"task": ("due",), "article": ("due",), "resource": ()}.get(item["kind"], ("due", "decision", "start"))
        if not isinstance(item["signs"], dict) or not all(k in days and isinstance(v, bool) for k, v in item["signs"].items()):
            raise Problem("Invalid choice of days for the landscape.")
    # The one row in the plan where a task or application is placed.
    if item.get("paper") and item["paper"] != COMMON and kinds.get(item["paper"]) != "article":
        raise Problem("Choose an article that exists, or common.")
    # A task can wait for how an application goes, or for an article or another task to be ready.
    if item.get("after"):
        kind = kinds.get(item["after"])
        if item["after"] == item["id"] or kind not in (*OPPORTUNITIES, "article", "task"):
            raise Problem("A task can wait for an application, an article or another task that exists.")
        if item.get("outcome", "") not in ("", "yes", "no") or (item.get("outcome") == "no" and kind not in OPPORTUNITIES):
            raise Problem("The outcome is yes, or no for an application.")
    if "proposed" in item:
        waiting = item["proposed"]
        if (not isinstance(waiting, dict) or waiting.keys() - PROPOSABLE
                or not all(isinstance(v, dict) and v.keys() == {"value", "why"} and isinstance(v["why"], str) for v in waiting.values())):
            raise Problem("Propose changes with the command propose.")
    if "position" in item:
        pos = item["position"]
        if (item["kind"] not in ("task", "article") or type(pos) not in (int, float)
                or not -1e15 < pos < 1e15 or not math.isfinite(pos)):
            raise Problem("Invalid position in the list.")
    if "manuscript" in item:
        if item["kind"] != "article":
            raise Problem("Only articles can have a current manuscript.")
        if item["manuscript"] and kinds.get(item["manuscript"]) != "resource":
            raise Problem("The manuscript has to be a document that exists.")
    for field in (*DATES, "since"):
        _check_date(item.get(field), field)
    if item.get("start") and item.get("end") and item["start"] > item["end"]:
        raise Problem("The start cannot be after the end.")
    if item.get("opens") and item.get("due") and item["opens"] > item["due"]:
        raise Problem("Applications cannot open after the deadline.")
    for field in ("articles", "related"):
        ids = item[field]
        if not isinstance(ids, list) or not all(isinstance(i, str) for i in ids):
            raise Problem("{0} takes a list of IDs.", field)
        if len(set(ids)) != len(ids) or item["id"] in ids:
            raise Problem("A link cannot be repeated or point to the record itself.")
        for ref in ids:
            if ref not in kinds or (field == "articles" and kinds[ref] != "article"):
                raise Problem("Invalid link in {0}: {1}", field, ref)
    _check_url(item.get("url", ""))
    if "journals" in item:
        rows = item["journals"]
        if item["kind"] != "article" or not isinstance(rows, list):
            raise Problem("Only articles can have journals, in a list.")
        for row in rows:
            if (not isinstance(row, dict) or row.keys() - {"name", "status", "url", "date"}
                    or not all(isinstance(v, str) and "\0" not in v for v in row.values())
                    or not row.get("name", "").strip() or row.get("status") not in JOURNAL):
                raise Problem("A journal needs a name and a status: {0}.", ", ".join(JOURNAL))
            _check_url(row.get("url", ""))
            _check_date(row.get("date", ""), "date")
        if len({row["name"].strip().lower() for row in rows}) != len(rows):
            raise Problem("The article has that journal already.")
    root, path = item.get("root", ""), item.get("path", "")
    if root or path:
        if item["kind"] != "resource" or root not in ("general", "icloud", "home", "github"):
            raise Problem("Choose a valid root for the document.")
        if Path(path).is_absolute() or ".." in Path(path).parts:
            raise Problem("Give a relative path inside the chosen folder.")


def _append(db, item, actor):
    db.execute("INSERT INTO revisions (id, version, actor, body) VALUES (?, ?, ?, ?)",
               (item["id"], item["version"], actor, json.dumps(item, ensure_ascii=False)))


def _new(record, key):
    return {**record, "id": key, "version": 1, "shared": False,
            "articles": record.get("articles", []), "related": record.get("related", [])}


def seed(records):
    """Insert a complete initial dataset in a single transaction, once."""
    with _db(write=True) as db:
        if db.execute("SELECT 1 FROM revisions LIMIT 1").fetchone():
            return False
        items = {}
        for record in records:
            key = record.get("id") if isinstance(record, dict) else None
            if not isinstance(key, str) or not re.fullmatch(r"[a-zA-Z0-9_-]+", key):
                raise Problem("There is an invalid ID among the records.")
            if key in items:
                raise Problem("The same ID occurs twice: {0}", key)
            items[key] = _new(record, key)
        if not items:
            raise Problem("There are no records.")
        kinds = {key: item.get("kind") for key, item in items.items()}
        for item in items.values():
            _validate(item, kinds)
            _append(db, item, "import")
        return True


def _prepare(record, current):
    if not isinstance(record, dict):
        raise Problem("Give a record as a JSON object.")
    key = record.get("id")
    if key is None or key == "":
        if record.get("version") not in (0, None):
            raise Conflict("The ID of the record is missing.")
        item = _new(record, uuid4().hex)
    else:
        if not isinstance(key, str) or key not in current:
            raise Conflict("The record no longer exists. Read the list again.")
        previous = current[key]
        if type(record.get("version")) is not int or record["version"] != previous["version"]:
            raise Conflict("The record has changed or the version is missing. Read it again.")
        item = {**previous, **record, "version": previous["version"] + 1}
        if item["kind"] != previous["kind"]:
            raise Problem("A record cannot change kind.")
    _validate(item, {k: v["kind"] for k, v in current.items()})
    # When only the month is known, the date is the last day of it. Then nothing is late before the month is over.
    if item.get("month"):
        item["month"] = bool(item.get("due"))
        if item["month"]:
            day = date.fromisoformat(item["due"])
            item["due"] = day.replace(day=monthrange(day.year, day.month)[1]).isoformat()
    # How long a task has waited is counted from the day it was marked.
    if item.get("waiting"):
        if not item.get("since") and not current.get(key, {}).get("waiting"):
            item["since"] = date.today().isoformat()
    else:
        item.pop("since", None)
    # The status of an article is in the person's own words. A status kept from before is left alone.
    allowed = {"article": (), "resource": (), "task": TASK}.get(item["kind"], APPLICATION)
    status = record.get("status")
    if allowed and status and status not in allowed and status != current.get(key, {}).get("status"):
        raise Problem("Choose a status: {0}.", ", ".join(allowed))
    if not item.get("after"):
        item.pop("outcome", None)
    # A proposal is settled when the plan says the same, whoever wrote it.
    waiting = {k: v for k, v in item.pop("proposed", {}).items() if (item.get(k) or "") != (v["value"] or "")}
    if waiting:
        item["proposed"] = waiting
    return item


def bring_up_to_date():
    """Let an older plan follow a newer app. A backup is made first, and all of it is saved or nothing."""
    # A single file that is only looked into stays as it is.
    if os.environ.get("PHD_DB") or not place.database().exists():
        return 0
    with _db() as db:
        old = _layout(db)
    if old == LAYOUT:
        _rename()  # in case it was interrupted after the plan itself was saved
        return 0
    backup()
    with _db(write=True) as db:
        old, current = _layout(db), _all(db)
        records = copy.deepcopy(list(current.values()))
        for step in range(old + 1, LAYOUT + 1):
            records = CHANGES[step](records)
        kinds = {item["id"]: item["kind"] for item in records}
        count = 0
        for item in records:
            old = current.get(item["id"])
            if item == old:
                continue
            item = {**item, "version": old["version"] + 1 if old else 1}
            _validate(item, kinds)
            _append(db, item, "upgrade")
            count += 1
        db.execute(f"PRAGMA user_version = {LAYOUT}")
    _rename()
    return count


def _rename():
    folder = place.folder()
    for old, new in changes.NAMES.items():
        # The folder around a file has got its new name by then.
        source = folder / new.rpartition("/")[0] / old.rpartition("/")[2]
        if source.exists() and not (folder / new).exists():
            source.rename(folder / new)


def preview(record):
    """Return a validated proposed revision without appending it."""
    return _prepare(record, {item["id"]: item for item in state()})


def save(record, actor="web"):
    with _db(write=True) as db:
        item = _prepare(record, _all(db))
        _append(db, item, actor)
        return item


def _refused(db, key):
    """What the person has said no to: the field and the value that was proposed."""
    found, before = [], {}
    for actor, body in db.execute("SELECT actor, body FROM revisions WHERE id=? ORDER BY version", (key,)):
        item = json.loads(body)
        now = item.get("proposed", {})
        for field, entry in before.items():
            if actor == "web" and field not in now and (item.get(field) or "") != (entry["value"] or ""):
                found.append((field, entry["value"]))
        found = [(f, v) for f, v in found if now.get(f, {}).get("value") != v]
        before = now
    return found


def propose(record, actor=AGENT, force=False):
    """Suggest other values for what the plan says already. Nothing else changes before the person approves."""
    if not isinstance(record, dict):
        raise Problem("Give a record as a JSON object.")
    values = {k: v for k, v in record.items() if k not in ("id", "version", "kind", "why")}
    why = record.get("why", "")
    if not values or values.keys() - PROPOSABLE:
        raise Problem("Changes can be proposed to: {0}.", ", ".join(sorted(PROPOSABLE)))
    if not isinstance(why, str) or not why.strip():
        raise Problem("Say why in one sentence, in why.")
    with _db(write=True) as db:
        current = _all(db)
        previous = current.get(record.get("id"))
        if not previous:
            raise Conflict("The record no longer exists. Read the list again.")
        # A day in place of a month.
        if previous.get("month") and "due" in values:
            values.setdefault("month", False)
        # It has to be possible to save as it stands.
        checked = _prepare({"id": record["id"], "version": record.get("version"), **values}, current)
        entries = {k: {"value": checked.get(k, v), "why": why.strip()} for k, v in values.items()
                   if (previous.get(k) or "") != (checked.get(k, v) or "")}
        if not entries:
            raise Problem("The plan says that already.")
        refused = [k for k, v in _refused(db, record["id"]) if k in entries and entries[k]["value"] == v]
        if refused and not force:
            raise Problem("The person has said no to this already: {0}. Use --force only if something new speaks for it.", ", ".join(refused))
        item = {**previous, "version": previous["version"] + 1, "proposed": {**previous.get("proposed", {}), **entries}}
        _validate(item, {k: v["kind"] for k, v in current.items()})
        _append(db, item, actor)
        return item


def backup():
    """Make a consistent standalone snapshot, then test restoring it in memory."""
    if not place.database().exists():
        raise Problem("There is no plan to back up yet.")
    folder = place.database().parent / "backups"
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    target = folder / f"plan-{stamp}-{uuid4().hex[:6]}.sqlite3"
    temp = target.with_suffix(".partial")
    try:
        with _db() as source, closing(sqlite3.connect(temp)) as dest:
            source.backup(dest)
        with closing(sqlite3.connect(temp)) as copy, closing(sqlite3.connect(":memory:")) as test:
            copy.backup(test)
            if test.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise sqlite3.DatabaseError("The backup could not be verified.")
            _all(test)
        temp.replace(target)
    finally:
        temp.unlink(missing_ok=True)
    return str(target)


def adopt(source):
    """Fill an empty plan from a backup or from the folder of another plan. The source is only read."""
    source = Path(source).expanduser().absolute()
    file = source / "plan.sqlite3" if source.is_dir() else source
    if not file.is_file():
        raise Problem("There is no plan in {0}.", source)
    if state():
        raise Problem("There is a plan already. It is never overwritten.")
    target = place.database()
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    temp = target.with_suffix(".partial")
    try:
        with closing(sqlite3.connect(f"{file.as_uri()}?mode=ro", uri=True)) as old, closing(sqlite3.connect(temp)) as new:
            old.backup(new)
        with closing(sqlite3.connect(temp)) as new:
            if new.execute("PRAGMA integrity_check").fetchall() != [("ok",)] or not _all(new):
                raise Problem("There is no readable plan in the file.")
        temp.replace(target)
    finally:
        temp.unlink(missing_ok=True)
    if source.is_dir():
        for name in ("backups", "shared", "documents", *(n for n in changes.NAMES if "." not in n)):
            if (source / name).is_dir():
                shutil.copytree(source / name, target.parent / changes.NAMES.get(name, name), dirs_exist_ok=True)
        for name in ("about-me.md", "om-mig.md"):
            if (source / name).is_file():
                shutil.copy2(source / name, target.parent / "about-me.md")
    bring_up_to_date()
    return len(state())
