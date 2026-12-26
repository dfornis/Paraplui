@echo off
rem Read and change the plan on Windows: plan list, plan show ID, plan --help
setlocal
cd /d "%~dp0"
if exist "python\python.exe" (python\python.exe -B -X utf8 -m organizer.cli %*) else (py -3 -B -X utf8 -m organizer.cli %*)
