@echo off
cd /d "%~dp0"
node tools\build.mjs --watch %*
pause
