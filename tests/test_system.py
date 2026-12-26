"""Files on another kind of computer, without opening any."""
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import MagicMock, patch

from organizer import system, window


class SystemTests(unittest.TestCase):
    def test_windows_opens_shows_and_chooses(self):
        with patch.object(system, "NAME", "windows"), patch.object(system.subprocess, "run") as run, \
                patch.object(os, "startfile", create=True) as start, \
                patch.object(subprocess, "CREATE_NO_WINDOW", 1, create=True):
            system.open_file("C:/Users/x/Möte.docx")
            start.assert_called_once()
            run.return_value = subprocess.CompletedProcess([], 1)
            system.show("C:/a b/Möte.docx")
            self.assertEqual(run.call_args.args[0], 'explorer.exe /select,"C:/a b/Möte.docx"')
            run.return_value = subprocess.CompletedProcess([], 0, stdout="/a b/Möte.docx".encode())
            self.assertEqual(system.choose(False), str(Path("/a b/Möte.docx")))
            run.return_value = subprocess.CompletedProcess([], 0, stdout=b"")
            with self.assertRaisesRegex(ValueError, "Nothing was chosen"):
                system.choose(True)

    def test_window_closes_the_server_after_itself(self):
        own = MagicMock()
        with patch.object(window, "running", return_value=False), patch.object(window, "browser", return_value="edge"), \
                patch.object(window.store, "bring_up_to_date"), patch.object(window.place, "prepare"), \
                patch.object(window.server, "ThreadingHTTPServer", return_value=own), \
                patch.object(window, "QUICK", 0), patch.object(window, "window") as shown:
            window.main()
        shown.assert_called_once_with("edge")
        own.shutdown.assert_called_once_with()

    def test_a_window_that_is_open_already_shares_the_server(self):
        with patch.object(window, "running", return_value=True), patch.object(window, "browser", return_value="edge"), \
                patch.object(window.server, "ThreadingHTTPServer") as made, patch.object(window, "window") as shown:
            window.main()
        made.assert_not_called()
        shown.assert_called_once_with("edge")


if __name__ == "__main__":
    unittest.main()
