"""Paraplui in a window of its own without the app for Mac: the server, and Edge or Chrome without an address field.

The window has a profile of its own, so it can be told when it is closed. Then the server stops."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import threading
import time
from urllib.request import urlopen
import webbrowser

from . import place, server, store

PORT = 8770
QUICK = 5  # seconds. No one opens and closes the app that fast
URL = f"http://{server.LOOPBACK}:{PORT}/"
PLACES = ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")


def browser():
    """Edge is part of Windows. Chrome will do as well."""
    for name in PLACES:
        for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            file = Path(os.environ.get(base) or "/none") / name
            if file.is_file():
                return str(file)
    return next(filter(None, map(shutil.which, ("msedge", "microsoft-edge", "google-chrome", "chromium"))), None)


def running():
    """If Paraplui answers already, that one is shown."""
    try:
        with urlopen(URL + "api/state", timeout=2) as answer:
            return "records" in json.load(answer)
    except (OSError, ValueError):
        return False


def window(program):
    kept = Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".cache") / "Paraplui" / "window"
    kept.mkdir(parents=True, exist_ok=True)
    return subprocess.run([program, f"--app={URL}", f"--user-data-dir={kept}", "--window-size=1240,860",
                           "--no-first-run", "--no-default-browser-check", "--disable-background-mode"])


def main():
    program = browser()
    if running():
        return window(program) if program else webbrowser.open(URL)
    store.bring_up_to_date()
    place.prepare()
    own = server.ThreadingHTTPServer((server.LOOPBACK, PORT), server.Handler)
    if not program:
        # A page in an ordinary browser cannot tell when it is closed, so the server stays until the computer is turned off.
        webbrowser.open(URL)
        return own.serve_forever()
    serving = threading.Thread(target=own.serve_forever, daemon=True)
    serving.start()
    began = time.monotonic()
    window(program)
    if time.monotonic() - began < QUICK:
        # The browser handed the window over to another process, so it cannot be told when it is closed.
        return serving.join()
    own.shutdown()
    own.server_close()


if __name__ == "__main__":
    # Started without a console there is nowhere to write, and the server writes a line for each request.
    if sys.stdout is None:
        sys.stdout = sys.stderr = open(os.devnull, "w", encoding="utf-8")
    try:
        main()
    except Exception as exc:
        if os.name == "nt":
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, str(exc), "Paraplui", 0x10)
        raise
