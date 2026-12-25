@echo off
cd /d "%~dp0"
git submodule update --init --remote -- art
if errorlevel 1 exit /b %errorlevel%
node art/_tools/validate.mjs
if errorlevel 1 exit /b %errorlevel%
node tools/build.mjs
