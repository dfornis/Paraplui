"""How older plans follow when the layout of the records changes.

Each function takes all records in the layout before and returns them in its own.
Never change one that has been in use. Add the next one, and raise LAYOUT in store.py."""

_STAGES = {"Idé": "idea", "Pågår": "in-progress", "Hos tidskrift": "with-journal", "Publicerad": "published"}
_JOURNALS = {"Tänkt": "considered", "Inskickad": "submitted", "Revidering": "revision",
             "Publicerad": "published", "Avslag": "rejected"}
_TASKS = {"Förslag": "suggested", "Ej påbörjad": "todo", "Halvklar": "half-done", "Klar": "done"}
_APPLICATIONS = {"Ej valt": "undecided", "Bevakar": "interested", "Planerar att söka": "to-apply",
                 "Planerar att delta": "to-attend", "Ansökt": "applied", "Antagen": "accepted",
                 "Beviljad": "granted", "Avslag": "rejected", "Avstår": "declined"}
_CERTAINTY = {"Bekräftat": "confirmed", "Bevaka": "awaited", "Villkor att kontrollera": "check-terms"}


def codes(records):
    """2: what is chosen from a list is kept as a code and not in the language of the interface."""
    for r in records:
        kind = r["kind"]
        if r.get("status") == "Arkiverad":
            r["removed"] = True
            r["status"] = r.get("previous", "")
        r.pop("previous", None)
        if kind == "article":
            r["stage"] = _STAGES.get(r.get("stage"), "in-progress")
            for row in r.get("journals", []):
                row["status"] = _JOURNALS[row["status"]]
        elif kind == "task":
            r["status"] = _TASKS.get(r.get("status"), r.get("status") or "todo")
        elif kind == "resource":
            r.pop("status", None)
        else:
            r["status"] = _APPLICATIONS.get(r.get("status"), r.get("status") or "undecided")
            if r.get("certainty") in _CERTAINTY:
                r["certainty"] = _CERTAINTY[r["certainty"]]
    return records


def no_suggestions(records):
    """3: a task is no longer suggested. Those that nobody had answered lie among the removed tasks, and can be restored there."""
    for r in records:
        if r["kind"] == "task" and r.get("status") == "suggested":
            r["status"] = "todo"
            r["removed"] = True
    return records


CHANGES = {2: codes, 3: no_suggestions}
# Files in the folder of the plan that got another name.
NAMES = {"dokument": "documents", "delning": "shared", "delning/lankar.json": "shared/links.json", "om-mig.md": "about-me.md"}
