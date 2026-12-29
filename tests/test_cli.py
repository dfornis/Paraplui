"""Adding calls from the command line, the way an agent does it."""
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from organizer import cli, store


class CliTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        ctx = patch.dict(os.environ, PHD_DB=str(Path(temp.name) / "plan.sqlite3"))
        ctx.start()
        self.addCleanup(ctx.stop)
        store.seed([{"id": "p", "kind": "article", "title": "Prisstudie"},
                    {"id": "c", "kind": "conference", "title": "Testkonferensen", "status": "declined",
                     "url": "https://example.org/2027/", "due": "2027-02-01"}])

    def run_cli(self, command, record, *extra, fails=False):
        out, err = StringIO(), StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            if fails:
                with self.assertRaises(SystemExit):
                    cli.main([command, json.dumps(record), *extra])
                return err.getvalue()
            cli.main([command, json.dumps(record), *extra])
        return json.loads(out.getvalue())

    def test_new_call_is_added_once(self):
        record = {"kind": "grant", "title": "Teststiftelsen", "status": "undecided", "due": "2027-03-01",
                  "url": "https://example.org/stiftelse", "articles": ["p"]}
        self.run_cli("preview", record)
        self.assertEqual(len(store.state()), 2)
        saved = self.run_cli("save", record)
        self.assertEqual((saved["version"], saved["shared"], saved["articles"]), (1, False, ["p"]))
        self.assertIn(saved["id"], self.run_cli("save", record, fails=True))
        self.assertEqual(len(store.state()), 3)

    def test_a_change_is_proposed_with_why(self):
        item = self.run_cli("propose", {"id": "c", "version": 1, "due": "2027-02-15", "why": "Flyttad"})
        self.assertEqual((item["due"], item["proposed"]["due"]["value"]), ("2027-02-01", "2027-02-15"))
        self.assertIn("why", self.run_cli("propose", {"id": "c", "version": 2, "due": "2027-02-16"}, fails=True))

    def test_missing_dates_are_pointed_out(self):
        record = {"kind": "grant", "title": "Teststiftelsen", "due": "2027-03-01"}
        self.assertEqual(cli.gaps(record), ["opens", "decision"])
        self.assertEqual(cli.gaps({**record, "opens": "2027-01-10", "decision": "2027-05-01"}), [])
        self.assertEqual(cli.gaps({"kind": "task", "title": "Läsa"}), [])

    def test_record_from_a_file(self):
        with TemporaryDirectory() as folder:
            file = Path(folder) / "ändring.json"
            file.write_text(json.dumps({"kind": "task", "title": "Läs “utkastet”", "status": "suggested"}), encoding="utf-8")
            with redirect_stdout(StringIO()) as out:
                cli.main(["save", f"@{file}"])
        self.assertEqual(json.loads(out.getvalue())["title"], "Läs “utkastet”")

    def test_changes_are_listed(self):
        self.run_cli("save", {"id": "c", "version": 1, "due": "2027-02-08"})
        out = StringIO()
        with redirect_stdout(out):
            cli.main(["changes", "--since", "2026-01-01"])
        self.assertEqual(json.loads(out.getvalue())[0]["changed"], {"due": ["2027-02-01", "2027-02-08"]})

    def test_same_call_is_recognised_but_not_another_year_or_round(self):
        base = {"kind": "conference", "status": "undecided"}
        for twin in ({"title": " testkonferensen "}, {"title": "Annat namn", "url": "https://example.org/2027"},
                     {"title": "Testkonferensen", "due": "2027-05-05"}):
            self.assertIn("Here already as c", self.run_cli("preview", {**base, **twin}, fails=True))
        self.run_cli("save", {**base, "title": "Testkonferensen", "due": "2028-02-01"})
        self.run_cli("save", {**base, "title": "Omgång 2", "url": "https://example.org/2027", "due": "2027-09-01"})
        self.run_cli("save", {**base, "title": "Testkonferensen"}, "--force")
        self.assertEqual(len(store.state()), 5)


if __name__ == "__main__":
    unittest.main()
