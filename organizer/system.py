"""What differs between macOS, Windows and Linux: opening and showing files, and choosing one."""
import os
from pathlib import Path
import subprocess
import sys

from .problem import Problem

NAME = {"darwin": "mac", "win32": "windows"}.get(sys.platform, "linux")
ICLOUD = Path.home() / ("Library/Mobile Documents/com~apple~CloudDocs" if NAME == "mac" else "iCloudDrive")

# Run in a Python of its own, since a window needs the first thread.
CHOOSER = """
import sys, tkinter
from tkinter import filedialog
root = tkinter.Tk()
root.withdraw()
root.attributes("-topmost", True)
path = filedialog.askdirectory(parent=root) if sys.argv[1] == "folder" else filedialog.askopenfilename(parent=root)
sys.stdout.buffer.write(str(path or "").encode("utf-8"))
"""


def choose(folder):
    """The whole path of what the person chooses in the file dialog of the system."""
    if NAME == "mac":
        script = f"POSIX path of ({'choose folder' if folder else 'choose file'})"
        result = subprocess.run(["/usr/bin/osascript", "-e", script], text=True, capture_output=True, timeout=180)
        if result.returncode and "-128" in result.stderr:
            raise Problem("Nothing was chosen.")
        path = result.stdout.rstrip("\n")
    else:
        result = subprocess.run([sys.executable, "-c", CHOOSER, "folder" if folder else "file"],
                                capture_output=True, timeout=180, **_quiet())
        path = result.stdout.decode("utf-8")
        if not result.returncode and not path:
            raise Problem("Nothing was chosen.")
    if result.returncode:
        raise Problem("The file dialog could not be shown. Write the path instead.")
    return str(Path(path))


def show(target):
    """Show a file or folder where it lies."""
    if NAME == "mac":
        _run(["/usr/bin/open", "-R", str(target)])
    elif NAME == "windows":
        # Explorer answers 1 also when it went well. It wants the path in quotes of its own.
        subprocess.run(f'explorer.exe /select,"{target}"', timeout=15)
    else:
        _run(["xdg-open", str(Path(target).parent)])


def open_file(target):
    """Open a document in its program, or a folder. The caller has checked what it is."""
    target = Path(target)
    if NAME == "mac":
        # Always send directories to Finder, even when macOS treats one as a package.
        _run(["/usr/bin/open", *(["-a", "Finder"] if target.is_dir() else []), str(target)])
    elif NAME == "windows":
        os.startfile(str(target))
    else:
        _run(["xdg-open", str(target)])


def _run(command):
    subprocess.run(command, check=True, capture_output=True, timeout=15)


def _quiet():
    # Without this a black window blinks past on Windows.
    return {"creationflags": subprocess.CREATE_NO_WINDOW} if NAME == "windows" else {}
