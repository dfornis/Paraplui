@echo off
rem Opens Paraplui on Windows, in a window of its own.
cd /d "%~dp0"
if exist "python\pythonw.exe" (start "" "python\pythonw.exe" -B -X utf8 -m organizer.window) else (start "" pyw -3 -B -X utf8 -m organizer.window)
