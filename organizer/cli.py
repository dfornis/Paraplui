"""Read and change the plan from the command line. Run ./plan --help in the folder of the app."""
import argparse
import json
from pathlib import Path
import sqlite3
import sys

from . import place, server, store
from .problem import Problem


def twin(record):
    """An application that looks like the same call, so agents do not add it twice."""
    if record.get("id") or record.get("kind") not in ("conference", "grant", "school"):
        return None
    def key(value):
        return " ".join(str(value or "").casefold().split()).rstrip("/")
    def near(a, b, size):
        return not a or not b or a[:size] == b[:size]
    title, url, due = key(record.get("title")), key(record.get("url")), record.get("due") or record.get("start")
    for old in store.state():
        if old["kind"] not in ("conference", "grant", "school"):
            continue
        when = old.get("due") or old.get("start")
        if (title == key(old["title"]) and near(due, when, 4)) or (url and url == key(old.get("url")) and near(due, when, 10)):
            return old
    return None


def gaps(record):
    """The dates an application still lacks, so that agents look for more than the deadline."""
    if record.get("kind") not in ("conference", "grant", "school") or record.get("removed"):
        return []
    return [key for key in ("opens", "due", "decision") if not record.get(key)]


def documents(key):
    """The files and links of one article, the current manuscript first."""
    records = {r["id"]: r for r in store.state()}
    article = records.get(key)
    if not article or article["kind"] != "article":
        raise Problem("No article with the ID {0}", key)
    rows = []
    for r in records.values():
        draft = article.get("manuscript") == r["id"]
        if r["kind"] != "resource" or r.get("removed") or not (
                draft or key in r["articles"] or key in r["related"] or r["id"] in article["related"]):
            continue
        path = server.ROOTS[r["root"]] / r["path"] if r.get("root") else None
        rows.append({"id": r["id"], "title": r["title"], "manuscript": draft, "url": r.get("url", ""),
                     "path": str(path) if path else "", "exists": bool(path and path.exists())})
    return sorted(rows, key=lambda row: not row["manuscript"])


def main(argv=None):
    parser = argparse.ArgumentParser(prog="plan", description="Read and change the plan. All answers are JSON.")
    commands = parser.add_subparsers(dest="command", required=True)
    listing = commands.add_parser("list", help="List or search the records.")
    listing.add_argument("--kind", choices=store.KINDS)
    listing.add_argument("--search", default="", help="Search IDs, titles and contents.")
    for action, help_text in (("show", "Show a record."), ("history", "Show the saved versions.")):
        commands.add_parser(action, help=help_text).add_argument("id")
    for action, help_text in (("preview", "Check a change and show the result without saving."),
                              ("propose", "Suggest other values for what is there, with why. The person approves them in the app."),
                              ("save", "Save one change.")):
        command = commands.add_parser(action, help=help_text)
        command.add_argument("json", nargs="?", default="-",
                             help="A JSON object, @FILE to read it from a file, or - for standard input. A change needs id and version.")
        if action != "preview":
            command.add_argument("--force", action="store_true", help="Go on although there is a similar one, or although the person has said no.")
    recent = commands.add_parser("changes", help="Show what has been added and changed, by the person and by you.")
    recent.add_argument("--since", default="", help="The first day, YYYY-MM-DD.")
    commands.add_parser("backup", help="Make a backup and check it.")
    commands.add_parser("where", help="Show where the plan is and how much it holds.")
    commands.add_parser("documents", help="Show the whole paths to the documents of an article.").add_argument("id")
    commands.add_parser("adopt", help="Fill an empty plan from a backup or the folder of another plan.").add_argument("source")
    args = parser.parse_args(argv)
    try:
        store.bring_up_to_date()
        place.prepare()
        if args.command == "list":
            result = [r for r in store.state()
                      if (not args.kind or r["kind"] == args.kind)
                      and args.search.casefold() in " ".join(map(str, r.values())).casefold()]
        elif args.command in ("show", "history"):
            versions = store.history(args.id)
            if not versions:
                raise Problem("Unknown ID: {0}", args.id)
            result = versions[-1]["record"] if args.command == "show" else versions
        elif args.command == "where":
            records = [r for r in store.state() if not r.get("removed")]
            result = {"plan": str(place.folder()), "app": str(place.APP),
                      "records": {kind: sum(r["kind"] == kind for r in records) for kind in store.KINDS}}
        elif args.command == "changes":
            store._check_date(args.since, "since")
            result = store.news(since=args.since, actor="")
        elif args.command == "documents":
            result = documents(args.id)
        elif args.command == "adopt":
            result = {"plan": str(place.folder()), "records": store.adopt(args.source)}
        elif args.command == "backup":
            result = {"path": store.backup()}
        else:
            data = (json.load(sys.stdin) if args.json == "-" else
                    json.loads(Path(args.json[1:]).expanduser().read_text(encoding="utf-8-sig")) if args.json.startswith("@") else
                    json.loads(args.json))
            old = twin(data) if isinstance(data, dict) and not getattr(args, "force", False) else None
            if old:
                raise Problem("Here already as {0}: {1} ({2}, {3}). Update that record, or use save --force if it is another call.",
                              old["id"], old["title"], old.get("due") or "no deadline", old.get("status", ""))
            result = (store.preview(data) if args.command == "preview" else
                      store.propose(data, force=args.force) if args.command == "propose" else store.save(data, actor="cli"))
            if isinstance(result, dict) and gaps(result):
                print("Note: no date for " + ", ".join(gaps(result)) + ". Look for it with the organiser, or say in notes that it is not given.",
                      file=sys.stderr)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except (ValueError, sqlite3.Error, OSError) as exc:
        parser.exit(1, f"Error: {exc}\n")


if __name__ == "__main__":
    main()
