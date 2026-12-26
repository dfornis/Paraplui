"""Loopback-only desktop API for Paraplui, and the way to the files of the computer."""
import argparse
import errno
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sqlite3
import stat
import subprocess
import sys
import threading
from urllib.parse import urlsplit
import webbrowser

from . import place, share, store, system, webname
from .problem import Problem

WEB = place.APP / "web"
# New links are kept from the home folder, so they hold wherever the app lies.
ROOTS = {
    "general": place.documents(),
    "icloud": system.ICLOUD,
    "home": Path.home(),
    "github": place.APP.parent,
}
TYPES = {
    ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".woff2": "font/woff2",
    ".svg": "image/svg+xml", ".ico": "image/x-icon", ".png": "image/png",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
}
DOCUMENTS = {".docx", ".pdf", ".xlsx", ".pptx", ".pages", ".numbers", ".key",
             ".odt", ".ods", ".odp", ".csv", ".txt", ".rtf", ".md", ".tex",
             ".bib", ".png", ".jpg", ".jpeg", ".webp"}
LOOPBACK = "127.0.0.1"
# Windows would otherwise let two programs listen to the same port.
if system.NAME == "windows":
    ThreadingHTTPServer.allow_reuse_address = False
POLICY = ("default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
          "frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
# A shared page carries its own script and style and may not reach anything else.
SHARED = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
          "img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")


def local_path(root, relative):
    """Check permissions and containment again at open time, even after picking."""
    if not isinstance(root, str) or root not in ROOTS or not isinstance(relative, str):
        raise Problem("Choose a known folder.")
    rel = Path(relative)
    if rel.is_absolute() or ".." in rel.parts or "\x00" in relative:
        raise Problem("Give a relative path inside the chosen folder.")
    base = ROOTS[root].resolve(strict=True)
    target = (base / rel).resolve(strict=True)
    if not target.is_relative_to(base):
        raise Problem("The link points outside the chosen folder.")
    mode = target.stat().st_mode
    if stat.S_ISDIR(mode):
        if target.suffix.lower() in {".app", ".bundle", ".plugin", ".workflow", ".pkg"}:
            raise Problem("Programs and installers cannot be opened here.")
    elif (not stat.S_ISREG(mode) or target.suffix.lower() not in DOCUMENTS
          or mode & 0o111):
        raise Problem("Choose a folder or a document, such as PDF or Word.")
    if not os.access(target, os.R_OK):
        raise PermissionError
    return target


def pick(folder):
    return locate(system.choose(folder))


def locate(text):
    """Turn a full path into an approved root and a relative path."""
    if not isinstance(text, str) or "\x00" in text or not (text.startswith(("/", "~/", "~\\")) or Path(text).is_absolute()):
        raise Problem("Paste a web link or a whole path.")
    chosen = Path(text).expanduser()
    for item in store.state():
        # A file that is linked already keeps the address it has.
        if item["kind"] == "resource" and item.get("root") in ROOTS and ROOTS[item["root"]] / item.get("path", "") == chosen:
            target = local_path(item["root"], item["path"])
            return {"root": item["root"], "path": item["path"], "title": target.name}
    for name, base in ROOTS.items():
        if chosen.is_relative_to(base):
            path = chosen.relative_to(base).as_posix()
            target = local_path(name, path)
            return {"root": name, "path": path, "title": target.name}
    raise Problem("Choose something in your home folder or in iCloud Drive.")


def open_resource(record_id, reveal):
    item = next((r for r in store.state() if r["id"] == record_id), None)
    if not item or item["kind"] != "resource" or item.get("removed"):
        raise Problem("Choose a document in the plan.")
    target = local_path(item.get("root"), item.get("path"))
    (system.show if reveal else system.open_file)(target)
    return {"ok": True}


def current_state():
    return {"records": store.state(), "folder": place.short(place.APP), "path": str(place.APP),
            "system": system.NAME, "agent": store.latest()}


def action(route, body):
    if route == "/api/backup":
        return {"path": str(store.backup())}
    if route == "/api/save":
        if not isinstance(body.get("record"), dict):
            raise Problem("Give the record to save.")
        return store.save(body["record"], actor="web")
    if route == "/api/open":
        return open_resource(body.get("id"), body.get("reveal") is True)
    if route == "/api/history":
        return {"versions": store.history(body.get("id"))}
    if route == "/api/news":
        after, since = body.get("after", 0), body.get("since", "")
        if type(after) is not int or not isinstance(since, str):
            raise Problem("Something went wrong.")
        return {"news": store.news(after, since)}
    if route == "/api/name":
        return {"name": webname.name(body.get("url"))}
    if route == "/api/locate":
        return locate(body.get("path"))
    if route == "/api/preview":
        share.keep_preview(body.get("page"))
        return {"ok": True}
    if route == "/api/file":
        made = share.save(body.get("name"), body.get("page"))
        system.show(made)
        return {"name": made.name}
    if route == "/api/pick":
        return pick(body.get("folder") is True)
    # The interface is read from disk each time, so it can be newer than the server that runs.
    raise Problem("The app has been updated. Quit it and open it again.")


class Handler(BaseHTTPRequestHandler):
    def send_body(self, status, content_type, data, policy=POLICY):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy", policy)
        self.end_headers()
        self.wfile.write(data)

    def json(self, status, data):
        payload = json.dumps(data, ensure_ascii=True).encode("utf-8")
        self.send_body(status, "application/json; charset=utf-8", payload)

    def error(self, code, problem):
        """The interface translates the text and fills in the values."""
        self.json(code, {"error": getattr(problem, "text", str(problem)), "values": getattr(problem, "values", [])})

    def handle_api(self):
        host = self.headers.get("Host")
        port = self.server.server_port
        if host not in (f"{LOOPBACK}:{port}", f"localhost:{port}"):
            return self.error(403, "Invalid local host.")
        origin = self.headers.get("Origin")
        if (origin is not None or self.command == "POST") and origin != "http://" + host:
            return self.error(403, "The request has to come from the local app.")
        route = urlsplit(self.path).path
        if self.command == "POST":
            if self.headers.get("X-PhD") != "1":
                return self.error(403, "The request lacks the header of the app.")
            if self.headers.get_content_type() != "application/json":
                return self.error(415, "Send JSON.")
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 1_048_576:
                return self.error(400, "The request is empty or too large.")
            body = json.loads(self.rfile.read(size).decode("utf-8"))
            if not isinstance(body, dict):
                return self.error(400, "A JSON object is needed.")
            return self.json(200, action(route, body))
        if route == "/api/state":
            return self.json(200, current_state())
        if route == "/shared/preview":
            return self.send_body(200, TYPES[".html"], share.preview(), SHARED)
        asset = WEB / ("index.html" if route == "/" else route.lstrip("/"))
        if (asset.suffix not in TYPES or not asset.resolve().is_relative_to(WEB.resolve())
                or not asset.is_file()):
            return self.error(404, "There is no such page.")
        self.send_body(200, TYPES[asset.suffix], asset.read_bytes())

    def do_GET(self):
        try:
            self.handle_api()
        except store.Conflict as exc:
            self.error(409, exc)
        except (json.JSONDecodeError, UnicodeError):
            self.error(400, "The JSON could not be read.")
        except ValueError as exc:
            self.error(400, exc)
        except (FileNotFoundError, NotADirectoryError):
            self.error(404, "The file or folder is missing. Check the path.")
        except PermissionError:
            self.error(403, "Access denied. Check the permissions of the file and of the app.")
        except subprocess.TimeoutExpired:
            self.error(408, "It took too long. Try again.")
        except subprocess.CalledProcessError:
            self.error(400, "The file could not be opened. Try to show it in its folder.")
        except (sqlite3.Error, OSError, RuntimeError):
            self.error(500, "The plan could not be read or written.")

    do_POST = do_GET


def follow(stream):
    """Stop when the app that started the server is gone, however it ended."""
    while stream.read(1):
        pass
    os._exit(0)


def serve(port, launch, attached=False):
    try:
        server = ThreadingHTTPServer((LOOPBACK, port), Handler)
    except OSError as exc:
        if exc.errno != errno.EADDRINUSE or attached:
            raise
        print(f"Port {port} is in use. Choosing a free one.")
        server = ThreadingHTTPServer((LOOPBACK, 0), Handler)
    with server:
        url = f"http://{LOOPBACK}:{server.server_port}/"
        print(f"Paraplui  {url}\nStop with Ctrl+C.", flush=True)
        if attached:
            threading.Thread(target=follow, args=(sys.stdin.buffer,), daemon=True).start()
        if launch:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Start Paraplui on this computer.")
    parser.add_argument("--port", type=int, default=8770)
    parser.add_argument("--open", action="store_true", help="Open in the browser")
    parser.add_argument("--attached", action="store_true", help="Stop when the app that started the server quits")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("The port has to be between 0 and 65535.")
    try:
        store.bring_up_to_date()
        place.prepare()
        serve(args.port, args.open, args.attached)
    except PermissionError:
        parser.exit(1, "The local server could not start. Check the permissions of the folder.\n")
    except ValueError as exc:
        parser.exit(1, f"{exc}\n")
