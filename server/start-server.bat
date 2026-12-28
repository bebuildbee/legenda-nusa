@echo off
title Legenda Nusa Server
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download the LTS version from https://nodejs.org , install it, then run this file again.
  pause
  exit /b
)
if not exist node_modules (
  echo First start: installing what the server needs...
  call npm install
)
echo.
echo Starting Legenda Nusa server. Keep this window open while people play.
echo Close it to stop the server.
echo.
node server.js
pause
