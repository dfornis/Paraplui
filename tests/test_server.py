"""Exercise real HTTP parsing without opening a socket or invoking Finder."""
import errno
import io
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

from organizer import server, store


class Request:
    def __init__(self, data):
        self.data = io.BytesIO(data)
        self.reply = io.BytesIO()

    def makefile(self, *args):
        return self.data

    def sendall(self, data):
        self.reply.write(data)


class ServerTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.folder = self.base / "Test repo"
        self.folder.mkdir()
        self.document = self.folder / "Möte.docx"
        self.document.write_bytes(b"sample")
        self.records = [{"id": "paper", "kind": "article", "title": "Artikel"}]
        for ctx in (patch.dict(os.environ, PHD_DB=str(self.base / "test.sqlite3")),
                    patch.dict(server.ROOTS, {"home": self.folder}, clear=True),
                    patch.object(server.Handler, "log_message"),
                    patch.object(server.subprocess, "run")):
            mock = ctx.start()
            self.addCleanup(ctx.stop)
        self.run_cmd = mock

    def request(self, path, body=None, headers=None, status=200):
        method = "POST" if body is not None else "GET"
        head = {"Host": "127.0.0.1:8765"}
        data = b""
        if body is not None:
            data = json.dumps(body).encode()
            head.update({"Content-Type": "application/json", "Content-Length": str(len(data)),
                         "Origin": "http://127.0.0.1:8765", "X-PhD": "1"})
        head.update(headers or {})
        lines = [f"{method} {path} HTTP/1.1"]
        lines.extend(f"{k}: {v}" for k, v in head.items() if v is not None)
        req = Request(("\r\n".join(lines) + "\r\n\r\n").encode() + data)
        server.Handler(req, ("127.0.0.1", 9000), SimpleNamespace(server_port=8765))
        response, payload = req.reply.getvalue().split(b"\r\n\r\n", 1)
        self.assertEqual(int(response.split()[1]), status, payload)
        if b"application/json" not in response:
            return payload
        result = json.loads(payload)
        if status >= 400:
            self.assertIn("error", result)
        return result

    def test_history_and_names(self):
        store.seed(self.records)
        self.request("/api/save", {"record": {"id": "paper", "version": 1, "description": "Ny"}})
        versions = self.request("/api/history", {"id": "paper"})["versions"]
        self.assertEqual([v["record"].get("description", "") for v in versions], ["", "Ny"])
        with patch.object(server.webname, "name", return_value="Sidans namn"):
            self.assertEqual(self.request("/api/name", {"url": "https://example.org"})["name"], "Sidans namn")

    def test_port_in_use_falls_back_to_free_local_port(self):
        listener = MagicMock(server_port=55099)
        with patch.object(server, "ThreadingHTTPServer", side_effect=[
                OSError(errno.EADDRINUSE, "occupied"), listener]) as bind, \
                patch.object(server.webbrowser, "open") as launch, patch("builtins.print"):
            server.serve(8765, True)
        self.assertEqual([x.args[0] for x in bind.call_args_list],
                         [("127.0.0.1", 8765), ("127.0.0.1", 0)])
        launch.assert_called_once_with("http://127.0.0.1:55099/")
        listener.serve_forever.assert_called_once_with()

    def test_empty_plan_save_and_backup(self):
        empty = self.request("/api/state")
        self.assertEqual(empty["records"], [])
        self.assertTrue(empty["folder"])
        first = self.request("/api/save", {"record": {"kind": "article", "title": "Först"}})
        change = {"record": {"id": first["id"], "version": 1, "status": "Utkast"}}
        updated = self.request("/api/save", change)
        self.assertEqual((updated["status"], updated["version"]), ("Utkast", 2))
        self.request("/api/save", change, status=409)
        self.assertEqual(self.request("/api/state")["records"], [updated])
        backup = Path(self.request("/api/backup", {})["path"])
        self.assertTrue(backup.is_file())
        self.assertTrue(backup.is_relative_to(self.base))

    def test_host_origin_and_json(self):
        self.request("/api/state", headers={"Host": "example.org"}, status=403)
        for headers in ({"Host": "example.org"}, {"Origin": "http://example.org"},
                        {"Origin": None}, {"Origin": "null"}, {"X-PhD": None}):
            self.request("/api/save", {}, headers=headers, status=403)
        self.request("/api/save", {}, headers={"Content-Type": "text/plain"}, status=415)
        self.request("/api/save", [], status=400)
        self.assertFalse(store.state())

    def test_assets_and_private_files(self):
        web = self.folder / "web"
        web.mkdir()
        (web / "index.html").write_text("ok")
        (web / "app.js").write_text("ok")
        (self.folder / "private.js").write_text("private")
        (web / "unsafe.js").symlink_to(self.folder / "private.js")
        with patch.object(server, "WEB", web):
            self.assertEqual(self.request("/"), b"ok")
            self.assertEqual(self.request("/app.js?v=1"), b"ok")
            for path in ("/../private.js", "/unsafe.js", "/../Möte.docx", "/api/save"):
                self.request(path, status=404)

    def test_known_items_only_and_reveal(self):
        store.seed(self.records)
        item = self.request("/api/save", {"record": {
            "kind": "resource", "root": "home", "path": self.document.name,
            "title": "Manuskript", "articles": ["paper"]}})
        for body in ({"path": "Möte.docx"}, {"id": "paper"}, {"id": "no-such-id"}):
            self.request("/api/open", body, status=400)
        self.run_cmd.assert_not_called()
        opening = {"id": item["id"], "reveal": True}
        self.request("/api/open", opening)
        self.assertEqual(self.run_cmd.call_args.args[0],
                         ["/usr/bin/open", "-R", str(self.document.resolve())])
        self.run_cmd.reset_mock()
        with patch.object(server.os, "access", return_value=False):
            self.request("/api/open", opening, status=403)
        self.document.rename(self.folder / "Flyttat.docx")
        self.request("/api/open", opening, status=404)
        self.run_cmd.assert_not_called()

    def test_only_safe_documents_within_roots(self):
        (self.base / "private.pdf").touch()
        (self.folder / "escape.pdf").symlink_to(self.base / "private.pdf")
        (self.folder / "Test.app").mkdir()
        (self.folder / "script.command").touch()
        self.document.chmod(0o755)
        for name in ("/etc", "../private.pdf", "escape.pdf", "script.command",
                     "Test.app", "Möte.docx"):
            with self.assertRaises(ValueError, msg=name):
                server.local_path("home", name)
        self.run_cmd.assert_not_called()

    def test_finder_under_allowed_root(self):
        self.run_cmd.return_value = subprocess.CompletedProcess(
            [], 0, stdout=str(self.document) + "\n", stderr="")
        picked = self.request("/api/pick", {"folder": False})
        self.assertEqual(picked, {"root": "home", "title": "Möte.docx", "path": "Möte.docx"})
        self.run_cmd.return_value.stdout = str(self.base / "outside")
        self.request("/api/pick", {}, status=400)

    def test_pasted_path_becomes_a_known_place(self):
        found = self.request("/api/locate", {"path": str(self.document)})
        self.assertEqual(found, {"root": "home", "title": "Möte.docx", "path": "Möte.docx"})
        for path in ("/etc/hosts", str(self.base), "", str(self.folder / "saknas.pdf")):
            self.request("/api/locate", {"path": path}, status=404 if "saknas" in path else 400)
        self.request("/api/locate", {"path": str(self.document)},
                     headers={"Origin": "http://example.org"}, status=403)
        self.run_cmd.assert_not_called()

    def test_shared_file_is_saved_and_shown_in_finder(self):
        page = "<!doctype html><p>hej</p>"
        name = self.request("/api/file", {"name": "../Pris: el/gas? 2026-12-22", "page": page})["name"]
        self.assertEqual(name, "Pris el gas 2026-12-22.html")
        made = server.place.folder() / "shared" / name
        self.assertEqual(made.read_text(), page)
        self.assertEqual(self.run_cmd.call_args.args[0], ["/usr/bin/open", "-R", str(made)])
        for body in ({"name": "x", "page": "text"}, {"page": page}, {"name": "x"}):
            self.request("/api/file", body, status=400)

    def test_newer_interface_is_told_to_restart(self):
        self.assertIn("updated", self.request("/api/later", {"id": "x"}, status=400)["error"])

    def test_preview_is_the_only_shared_page_that_is_served(self):
        page = "<!doctype html><p>hemligt</p>"
        self.request("/shared/preview", status=404)
        self.request("/api/preview", {"page": page})
        self.assertEqual(self.request("/shared/preview"), page.encode())
        self.request("/api/file", {"name": "Översikt", "page": page})
        for path in ("/shared/Översikt.html".replace("Ö", "%C3%96"), "/shared/links.json", "/shared/../plan.sqlite3"):
            self.request(path, status=404)
        self.request("/api/preview", {"page": "text"}, status=400)
