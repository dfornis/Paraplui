from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, redirect_stderr, redirect_stdout
from datetime import date
from io import StringIO
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

from organizer import cli, place, server, store


ARTICLE = {"id": "test", "kind": "article", "title": "Prisstudie", "notes": "Behåll"}
TASK = {"id": "idea", "kind": "task", "title": "Kontrollera", "articles": ["test"]}


class StoreTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.db = Path(temp.name) / "private" / "test.sqlite3"
        environment = patch.dict(os.environ, PHD_DB=str(self.db))
        environment.start()
        self.addCleanup(environment.stop)

    def test_preview_preserves_disk_and_existing_values(self):
        self.assertEqual(store.state(), [])
        proposal = store.preview({"kind": "task", "title": "Test", "shared": True})
        self.assertFalse(proposal["shared"])
        self.assertFalse(self.db.parent.exists())
        self.assertTrue(store.seed([TASK, ARTICLE]))
        edit = {"id": "test", "version": 1, "title": "Ny titel"}
        proposal = store.preview(edit)
        self.assertEqual(store.state()[1]["title"], "Prisstudie")
        self.assertEqual(store.save(edit), proposal)
        self.assertFalse(store.seed([ARTICLE, TASK]))
        task, article = store.state()
        self.assertEqual(task["id"], "idea")
        self.assertEqual(article["notes"], "Behåll")
        self.assertEqual(article["version"], 2)
        self.assertEqual(article["title"], "Ny titel")
        self.assertEqual([x["actor"] for x in store.history("test")], ["import", "web"])

    def test_a_proposal_changes_nothing_until_it_is_approved(self):
        store.seed([ARTICLE, TASK, {"id": "c", "kind": "conference", "title": "Testkonferensen", "due": "2027-02-01", "start": "2027-05-01", "end": "2027-05-03"}])
        given = {"id": "c", "version": 1, "due": "2027-02-10", "start": "2027-06-01", "end": "2027-06-03", "why": "Ny sida"}
        item = store.propose(given)
        self.assertEqual((item["due"], item["proposed"]["due"], item["version"]), ("2027-02-01", {"value": "2027-02-10", "why": "Ny sida"}, 2))
        # It is no news that something waits, only that it was changed.
        self.assertEqual(store.news(), [])
        # Approved, it is gone, and so is one that the person has written on their own.
        left = {k: v for k, v in item["proposed"].items() if k != "due"}
        item = store.save({"id": "c", "version": 2, "due": "2027-02-10", "proposed": left})
        self.assertEqual((item["due"], sorted(item["proposed"])), ("2027-02-10", ["end", "start"]))
        item = store.save({"id": "c", "version": 3, "start": "2027-06-01", "end": "2027-06-03"})
        self.assertNotIn("proposed", item)

    def test_what_the_person_said_no_to_is_not_proposed_again(self):
        store.seed([ARTICLE, TASK])
        store.propose({"id": "test", "version": 1, "notes": "Annat", "why": "Prov"})
        store.save({"id": "test", "version": 2, "proposed": {}})
        with self.assertRaisesRegex(ValueError, "said no"):
            store.propose({"id": "test", "version": 3, "notes": "Annat", "why": "Prov"})
        self.assertEqual(store.propose({"id": "test", "version": 3, "notes": "Något tredje", "why": "Prov"})["notes"], "Behåll")
        self.assertIn("notes", store.propose({"id": "test", "version": 4, "notes": "Annat", "why": "Prov"}, force=True)["proposed"])

    def test_a_proposal_has_to_be_possible_and_to_say_why(self):
        store.seed([ARTICLE, TASK])
        for bad in ({"id": "test", "version": 1, "notes": "Annat"}, {"id": "test", "version": 1, "shared": True, "why": "Prov"},
                    {"id": "test", "version": 1, "stage": "Skrivs", "why": "Prov"}, {"id": "test", "version": 1, "notes": "Behåll", "why": "Prov"},
                    {"id": "saknas", "version": 1, "notes": "Annat", "why": "Prov"}, {"id": "test", "version": 7, "notes": "Annat", "why": "Prov"}):
            with self.assertRaises(ValueError):
                store.propose(bad)
        with self.assertRaises(ValueError):
            store.save({"id": "test", "version": 1, "proposed": {"notes": "Annat"}})
        # A day in place of a month takes the month away too.
        store.save({"id": "idea", "version": 1, "due": "2027-03-01", "month": True})
        item = store.propose({"id": "idea", "version": 2, "due": "2027-03-10", "why": "Prov"})
        self.assertEqual({k: v["value"] for k, v in item["proposed"].items()}, {"due": "2027-03-10", "month": False})

    def test_a_task_can_wait_for_an_answer(self):
        store.seed([ARTICLE, TASK, {"id": "c", "kind": "grant", "title": "Teststiftelsen"}])
        task = store.save({"id": "idea", "version": 1, "after": "c", "outcome": "no"})
        for bad in ({"after": "saknas"}, {"after": "idea"}, {"outcome": "maybe"}, {"after": "test"}):
            with self.assertRaises(ValueError):
                store.save({"id": "idea", "version": 2, **bad})
        with self.assertRaises(ValueError):
            store.save({"id": "test", "version": 1, "after": "c"})
        self.assertEqual(task["outcome"], "no")
        self.assertNotIn("outcome", store.save({"id": "idea", "version": 2, "after": ""}))

    def test_stage_place_and_hidden_are_validated(self):
        store.seed([ARTICLE, TASK])
        self.assertEqual(store.save({"id": "test", "version": 1, "stage": "idea"})["stage"], "idea")
        task = store.save({"id": "idea", "version": 1, "paper": "common"})
        task = store.save({"id": "idea", "version": task["version"], "paper": "test"})
        for bad in ({"id": "test", "version": 2, "stage": "Skrivs"},
                    {"id": "idea", "version": task["version"], "stage": "idea"},
                    {"id": "idea", "version": task["version"], "paper": "saknas"},
                    {"id": "idea", "version": task["version"], "paper": "idea"},
                    {"id": "idea", "version": task["version"], "hidden": "ja"},
                    {"id": "idea", "version": task["version"], "pinned": "ja"}):
            with self.assertRaises(ValueError, msg=bad):
                store.save(bad)

    def test_the_days_in_the_landscape_are_kept(self):
        store.seed([ARTICLE, TASK])
        call = store.save({"kind": "conference", "title": "Mötet", "signs": {"due": False, "decision": True}})
        self.assertEqual(call["signs"], {"due": False, "decision": True})
        self.assertEqual(store.save({"id": call["id"], "version": 1, "signs": {}})["signs"], {})
        self.assertEqual(store.save({"id": "idea", "version": 1, "signs": {"due": True}})["signs"], {"due": True})
        for kind, wrong in (("task", {"start": True}), ("conference", {"due": "ja"}), ("conference", True), ("conference", {"opens": True})):
            with self.assertRaises(ValueError, msg=wrong):
                store.save({"kind": kind, "title": "Fel", "signs": wrong})

    def test_journals_are_validated(self):
        store.seed([ARTICLE, TASK])
        good = [{"name": "Testtidskriften", "status": "revision", "url": "https://example.org", "date": "2027-03-01"}]
        self.assertEqual(store.save({"id": "test", "version": 1, "journals": good})["journals"], good)
        for rows in ("text", [{"name": " ", "status": "considered"}], [{"name": "A", "status": "Kanske"}],
                     [{"name": "A", "status": "considered", "url": "javascript:alert(1)"}],
                     [{"name": "A", "status": "revision", "date": "2027-02-31"}],
                     [{"name": "A", "status": "considered", "extra": "x"}], good + good):
            with self.assertRaises(ValueError, msg=rows):
                store.save({"id": "test", "version": 2, "journals": rows})
        with self.assertRaises(ValueError):
            store.save({"id": "idea", "version": 1, "journals": good})

    def test_a_month_is_its_last_day(self):
        store.seed([ARTICLE, TASK])
        saved = store.save({"id": "idea", "version": 1, "due": "2027-02-03", "month": True, "waiting": True, "deadline": True})
        self.assertTrue(saved["deadline"])
        self.assertEqual((saved["due"], saved["month"], saved["waiting"]), ("2027-02-28", True, True))
        self.assertFalse(store.save({"id": "idea", "version": 2, "due": ""})["month"])
        for wrong in ({"month": True}, {"waiting": True}, {"deadline": True}):
            with self.assertRaisesRegex(ValueError, "another kind"):
                store.preview({"id": "test", "version": 1, **wrong})
        with self.assertRaises(ValueError):
            store.preview({"id": "idea", "version": 3, "coauthors": "Ada"})
        self.assertEqual(store.preview({"id": "test", "version": 1, "stage": "accepted", "coauthors": "Ada", "onpage": True,
                                        "journals": [{"name": "A", "status": "accepted"}]})["stage"], "accepted")

    def test_how_long_a_task_has_waited(self):
        task = store.save({"kind": "task", "title": "Kommentarer", "status": "todo", "waiting": True})
        today = date.today().isoformat()
        self.assertEqual(task["since"], today)
        done = store.save({"id": task["id"], "version": 1, "waiting": False})
        self.assertNotIn("since", done)
        # Tasks from before the day was kept get it from their history.
        with store._db(write=True) as db:
            for version, body in ((3, {"waiting": True}), (4, {"waiting": True, "title": "Ny"})):
                item = {**{k: v for k, v in done.items() if k != "waiting"}, **body, "version": version}
                db.execute("INSERT INTO revisions (id, version, actor, recorded, body) VALUES (?, ?, 'web', ?, ?)",
                           (task["id"], version, f"2026-11-0{version} 08:00:00", json.dumps(item)))
        found = next(r for r in store.state() if r["id"] == task["id"])
        self.assertEqual(found["since"], "2026-11-03")
        kept = store.save({"id": task["id"], "version": 4, "title": "Annan"})
        self.assertNotIn("since", kept)
        self.assertEqual(next(r for r in store.state() if r["id"] == task["id"])["since"], "2026-11-03")

    def test_news_tells_what_the_agent_did(self):
        store.seed([ARTICLE, TASK])
        self.assertEqual((store.latest(), store.news()), (0, []))
        grant = store.save({"kind": "grant", "title": "Fonden", "due": "2027-03-01"}, actor="cli")
        seen = store.latest()
        store.save({"id": "test", "version": 1, "title": "Min titel"})
        store.save({"id": grant["id"], "version": 1, "due": "2027-03-08"}, actor="cli")
        store.save({"id": grant["id"], "version": 2, "due": "2027-03-09", "notes": "Flyttad"}, actor="cli")
        self.assertEqual([(n["title"], n["added"]) for n in store.news()], [("Fonden", True)])
        [late] = store.news(after=seen)
        self.assertEqual((late["added"], late["changed"]), (False, {"due": ["2027-03-01", "2027-03-09"], "notes": ["", "Flyttad"]}))
        everyone = store.news(actor="")
        self.assertEqual([(n["title"], n["by"]) for n in everyone], [("Fonden", "llm"), ("Min titel", "person")])
        self.assertEqual(store.news(since="2999-01-01", actor=""), [])

    def test_failed_seed_is_atomic(self):
        for invalid in [dict(TASK, due="2027-02-29"), ARTICLE, dict(TASK, articles=["missing"])]:
            with self.assertRaises(ValueError):
                store.seed([ARTICLE, invalid])
            self.assertEqual(store.state(), [])
        self.assertTrue(store.seed([ARTICLE]))

    def test_concurrent_updates_keep_one_version(self):
        store.seed([ARTICLE])
        def update(status):
            try:
                store.save({"id": "test", "version": 1, "status": status})
                return True
            except store.Conflict:
                return False
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sum(pool.map(update, ["Läst", "Granskat"])), 1)
        self.assertEqual(len(store.history("test")), 2)
        for version in (1, None, "2", 2.0, True):
            with self.assertRaises(store.Conflict):
                store.save({"id": "test", "version": version, "status": "Ny"})

    def test_manual_order_and_half_done_keep_import_fields(self):
        store.seed([dict(TASK, due="2027-01-08", priority="B"), ARTICLE])
        store.save({"id": "idea", "version": 1, "position": -0.5})
        store.save({"id": "idea", "version": 2, "status": "half-done"})
        task = store.state()[0]
        self.assertEqual((task["position"], task["status"], task["due"], task["priority"]),
                         (-0.5, "half-done", "2027-01-08", "B"))
        for invalid in [True, "1", None, float("nan"), float("inf")]:
            with self.assertRaises(ValueError):
                store.save({"id": "idea", "version": 3, "position": invalid})
        item = store.save({"kind": "task", "title": "Ny", "articles": ["test"]})
        self.assertNotIn("due", item)
        self.assertNotIn("priority", item)

    def test_overview_selection_does_not_change_sharing(self):
        store.seed([ARTICLE, TASK])
        for record, visible in [(ARTICLE, False), (TASK, True)]:
            saved = store.save({"id": record["id"], "version": 1, "overview": visible})
            self.assertIs(saved["overview"], visible)
            self.assertFalse(saved["shared"])
        with self.assertRaises(ValueError):
            store.save({"id": "test", "version": 2, "overview": "false"})
        self.assertEqual([r["overview"] for r in store.state()], [False, True])

    def test_task_edits_keep_parent_and_notes_after_archive(self):
        store.seed([ARTICLE])
        text = "Första raden.\nAndra raden."
        task = store.save({"kind": "task", "title": "Tabell", "articles": ["test"],
                           "notes": text, "due": "2027-01-11", "status": "half-done"})
        for fields in ({"removed": True}, {"removed": False}, {"due": ""}):
            task = store.save(dict(fields, id=task["id"], version=task["version"]))
        self.assertEqual((task["status"], task["notes"], task["articles"], task["due"]),
                         ("half-done", text, ["test"], ""))

    def test_validation(self):
        store.seed([ARTICLE, TASK])
        for fields in [
            {"articles": ["idea"]}, {"related": ["unknown"]}, {"root": "icloud", "path": "/etc"},
            {"root": "general", "path": "notes/../outside"}, {"root": "other"},
            {"url": "javascript:alert(1)"}, {"url": "file:///test"}, {"url": "http://"},
            {"url": "https://x\\y/"}, {"title": "  "}, {"start": "2027-05-03", "end": "2027-04-04"},
            {"due": "2027-01-03T11:00:00"}, {"unknown": "x"},
        ]:
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                store.save({"title": "R", "kind": "resource", **fields})
        self.assertEqual(len(store.state()), 2)
        saved = store.save({"title": "R", "kind": "resource", "articles": ["test"],
                            "root": "home", "path": "Test Repo", "related": ["idea"]})
        self.assertTrue(saved["id"])
        self.assertEqual(saved["version"], 1)
        self.assertFalse(saved["shared"])
        self.assertEqual(store.state()[-1], saved)

    def test_restore_separate_backup(self):
        store.seed([ARTICLE, TASK])
        original = store.state()
        copy = Path(store.backup())
        self.assertEqual(copy.parent, self.db.parent / "backups")
        store.save({"id": "idea", "version": 1, "status": "done"})
        with patch.dict(os.environ, PHD_DB=str(copy)):
            self.assertEqual(store.state(), original)
            self.assertEqual(len(store.history("idea")), 1)
        self.assertEqual(len(store.history("idea")), 2)

    def test_manuscript_reference(self):
        resource = {"id": "draft", "kind": "resource", "title": "Manus",
                    "root": "icloud", "path": "Test/draft.docx", "articles": ["test"]}
        store.seed([dict(ARTICLE, manuscript="draft"), TASK, resource])
        self.assertEqual(store.state()[0]["manuscript"], "draft")
        for key, manuscript in [("test", "missing"), ("test", "idea"), ("test", None),
                                ("idea", "draft"), ("draft", "")]:
            with self.subTest(key=key, manuscript=manuscript), self.assertRaises(ValueError):
                store.save({"id": key, "version": 1, "manuscript": manuscript})
        detached = store.save({"id": "test", "version": 1, "manuscript": ""})
        self.assertEqual(detached["manuscript"], "")
        linked = store.save({"id": "test", "version": 2, "manuscript": "draft"})
        self.assertEqual(linked["manuscript"], "draft")

    def test_cli(self):
        def invoke(*args):
            output = StringIO()
            with redirect_stdout(output):
                cli.main(args)
            return json.loads(output.getvalue())
        self.assertEqual(invoke("list"), [])
        self.assertFalse(self.db.exists())
        store.seed([ARTICLE, TASK])
        edit = json.dumps({"id": "test", "version": 1, "status": "Ändrad"})
        expected = invoke("preview", edit)
        self.assertEqual(invoke("show", "test")["version"], 1)
        with patch("sys.stdin", StringIO(edit)):
            self.assertEqual(invoke("save", "-"), expected)
        self.assertEqual(invoke("list", "--kind", "article", "--search", "ÄND"), [expected])
        self.assertEqual(invoke("history", "test")[-1]["actor"], "cli")
        self.assertTrue(Path(invoke("backup")["path"]).is_file())
        with redirect_stderr(StringIO()), self.assertRaises(SystemExit) as error:
            invoke("save", edit)
        self.assertEqual(error.exception.code, 1)


class PlanFolderTest(unittest.TestCase):
    """The plan has a folder of its own and follows along when the app is replaced."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.plan = self.base / "plan"
        environment = patch.dict(os.environ, PHD_PLAN=str(self.plan))
        environment.start()
        self.addCleanup(environment.stop)
        os.environ.pop("PHD_DB", None)

    def layout(self, number):
        with closing(sqlite3.connect(self.plan / "plan.sqlite3")) as db, db:
            db.execute(f"PRAGMA user_version = {number}")

    def test_first_record_in_an_empty_plan(self):
        place.prepare()
        self.assertEqual(store.state(), [])
        self.assertEqual(store.save({"kind": "article", "title": "Först"})["version"], 1)
        self.assertEqual({p.name for p in self.plan.iterdir()},
                         {"documents", "about-me.md", "plan.sqlite3"})

    def test_the_plan_lies_in_the_app_and_git_leaves_it_alone(self):
        os.environ.pop("PHD_PLAN")
        self.assertEqual(place.folder(), place.APP / "my-plan")
        self.assertIn("my-plan/", (place.APP / ".gitignore").read_text().split())

    def test_own_text_stays(self):
        place.prepare()
        (self.plan / "about-me.md").write_text("Mitt ämne")
        place.prepare()
        self.assertEqual((self.plan / "about-me.md").read_text(), "Mitt ämne")

    def old_plan(self):
        """A plan from the first layout, where the choices were kept in Swedish."""
        records = [
            {"id": "a", "kind": "article", "title": "A", "stage": "Hos tidskrift", "status": "Fullt manus",
             "journals": [{"name": "J", "status": "Revidering"}]},
            {"id": "b", "kind": "article", "title": "B", "status": "Arkiverad", "previous": "Utkast"},
            {"id": "t", "kind": "task", "title": "T", "status": "Halvklar", "articles": ["a"]},
            {"id": "u", "kind": "task", "title": "U", "status": "Arkiverad", "previous": "Klar"},
            {"id": "c", "kind": "conference", "title": "C", "status": "Planerar att söka", "certainty": "Bekräftat"},
            {"id": "g", "kind": "grant", "title": "G", "status": "Eget ord", "certainty": "Halva summan"},
            {"id": "r", "kind": "resource", "title": "R", "status": "Arkiverad", "root": "home", "path": "r.docx"}]
        store.seed([{k: v for k, v in r.items() if k in ("id", "kind", "title")} for r in records])
        with closing(sqlite3.connect(self.plan / "plan.sqlite3")) as db, db:
            for r in records:
                db.execute("UPDATE revisions SET body = ? WHERE id = ?",
                           (json.dumps({"articles": [], "related": [], "shared": False, "version": 1, **r}), r["id"]))
        (self.plan / "dokument").mkdir()
        (self.plan / "dokument" / "a.txt").write_text("a")
        (self.plan / "delning").mkdir()
        (self.plan / "delning" / "lankar.json").write_text("{}")
        (self.plan / "om-mig.md").write_text("Mitt ämne")
        self.layout(1)

    def test_a_plan_in_swedish_gets_codes_and_new_names(self):
        self.old_plan()
        store.bring_up_to_date()
        place.prepare()
        plan = {r["id"]: r for r in store.state()}
        self.assertEqual([(r.get("stage"), r.get("status"), r.get("removed"), r.get("certainty")) for r in plan.values()],
                         [("with-journal", "Fullt manus", None, None), ("in-progress", "Utkast", True, None),
                          (None, "half-done", None, None), (None, "done", True, None),
                          (None, "to-apply", None, "confirmed"), (None, "Eget ord", None, "Halva summan"),
                          (None, None, True, None)])
        self.assertEqual(plan["a"]["journals"][0]["status"], "revision")
        self.assertEqual((self.plan / "about-me.md").read_text(), "Mitt ämne")
        self.assertEqual({p.relative_to(self.plan).as_posix() for p in self.plan.rglob("*") if p.parent.name != "backups"},
                         {"backups", "plan.sqlite3", "about-me.md", "documents", "documents/a.txt", "shared", "shared/links.json"})
        # A word the app does not know stays until it is changed, and is then one of the codes.
        store.save({"id": "g", "version": plan["g"]["version"], "notes": "x"})
        with self.assertRaises(ValueError):
            store.save({"id": "t", "version": plan["t"]["version"], "status": "Klar"})

    def test_adopting_a_plan_in_swedish(self):
        self.old_plan()
        with patch.dict(os.environ, PHD_PLAN=str(self.base / "new")):
            place.prepare()
            store.adopt(self.plan)
            self.assertEqual(store.state()[2]["status"], "half-done")
            self.assertEqual((place.folder() / "about-me.md").read_text(), "Mitt ämne")
            self.assertTrue((place.documents() / "a.txt").is_file())
            self.assertTrue((place.folder() / "shared" / "links.json").is_file())
            self.assertFalse((place.folder() / "dokument").exists())
        self.assertTrue((self.plan / "dokument" / "a.txt").is_file())

    def test_older_plan_is_brought_along_with_a_backup(self):
        store.save({"kind": "article", "title": "Prisstudie", "status": "Utkast"})
        rename = lambda records: [{**r, "status": r["status"].upper()} for r in records]
        with patch.object(store, "LAYOUT", 4), patch.object(store, "CHANGES", {4: rename}):
            self.assertEqual(store.bring_up_to_date(), 1)
            self.assertEqual(store.state()[0]["status"], "UTKAST")
            self.assertEqual(store.bring_up_to_date(), 0)
        copies = list((self.plan / "backups").iterdir())
        self.assertEqual(len(copies), 1)
        with patch.dict(os.environ, PHD_DB=str(copies[0])):
            self.assertEqual(store.state()[0]["status"], "Utkast")

    def test_suggested_tasks_lie_among_the_removed(self):
        store.save({"kind": "article", "title": "Prisstudie"})
        with patch.object(store, "TASK", ("suggested", *store.TASK)):
            store.save({"kind": "task", "title": "Förslag", "status": "suggested"})
        store.save({"kind": "task", "title": "Egen", "status": "half-done"})
        self.layout(2)
        self.assertEqual(store.bring_up_to_date(), 1)
        tasks = {r["title"]: (r["status"], bool(r.get("removed"))) for r in store.state() if r["kind"] == "task"}
        self.assertEqual(tasks, {"Förslag": ("todo", True), "Egen": ("half-done", False)})
        with self.assertRaises(ValueError):
            store.save({"kind": "task", "title": "Nytt", "status": "suggested"})

    def test_failed_change_leaves_the_plan_as_it_was(self):
        store.save({"kind": "article", "title": "Prisstudie"})
        before = store.state()
        broken = lambda records: [{**r, "title": ""} for r in records]
        with patch.object(store, "LAYOUT", 4), patch.object(store, "CHANGES", {4: broken}):
            with self.assertRaises(ValueError):
                store.bring_up_to_date()
        self.assertEqual(store.state(), before)

    def test_plan_from_a_newer_app_is_not_touched(self):
        store.save({"kind": "article", "title": "Prisstudie"})
        self.layout(store.LAYOUT + 1)
        for call in (store.state, store.bring_up_to_date, lambda: store.save({"kind": "task", "title": "A"})):
            with self.assertRaisesRegex(ValueError, "newer version"):
                call()

    def test_adopt_fills_an_empty_plan_only(self):
        store.save({"kind": "article", "title": "Prisstudie"})
        store.backup()
        (self.plan / "about-me.md").write_text("Mitt ämne")
        place.documents().mkdir()
        (self.plan / "documents" / "a.txt").write_text("a")
        original = store.state()
        for source in (self.plan, next((self.plan / "backups").iterdir())):
            with patch.dict(os.environ, PHD_PLAN=str(self.base / ("ny-" + source.name))):
                place.prepare()
                self.assertEqual(store.adopt(source), 1)
                self.assertEqual(store.state(), original)
                if source == self.plan:
                    self.assertEqual((place.documents() / "a.txt").read_text(), "a")
                    self.assertEqual((place.folder() / "about-me.md").read_text(), "Mitt ämne")
                with self.assertRaisesRegex(ValueError, "never overwritten"):
                    store.adopt(source)
        (self.base / "skräp").write_text("text")
        with patch.dict(os.environ, PHD_PLAN=str(self.base / "tom")):
            for source in ("saknas", "skräp"):
                with self.assertRaises((ValueError, sqlite3.Error)):
                    store.adopt(self.base / source)
            self.assertEqual(store.state(), [])

    def test_documents_have_full_paths(self):
        paper = store.save({"kind": "article", "title": "Prisstudie"})
        for title in ("Data", "Manus"):
            item = store.save({"kind": "resource", "title": title, "root": "home", "path": title + ".docx",
                               "articles": [paper["id"]]})
        store.save({"id": paper["id"], "version": 1, "manuscript": item["id"]})
        (self.base / "Manus.docx").touch()
        with patch.dict(server.ROOTS, home=self.base):
            rows = cli.documents(paper["id"])
        self.assertEqual([(r["title"], r["manuscript"], r["exists"]) for r in rows],
                         [("Manus", True, True), ("Data", False, False)])
        self.assertEqual(rows[0]["path"], str(self.base / "Manus.docx"))


if __name__ == "__main__":
    unittest.main()
