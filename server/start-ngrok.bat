@echo off
title Legenda Nusa - ngrok tunnel
cd /d "%~dp0"
set /p DOMAIN=<ngrok-domain.txt
if "%DOMAIN%"=="" (
  echo Put your ngrok static domain in ngrok-domain.txt first, for example:  your-name.ngrok-free.app
  pause
  exit /b
)
where ngrok >nul 2>nul
if errorlevel 1 (
  if exist ngrok.exe (set NGROK=ngrok.exe) else (
    echo ngrok is not installed. See README.md, step 3.
    pause
    exit /b
  )
) else (set NGROK=ngrok)
echo Players can now open:  https://%DOMAIN%
echo Keep this window open while people play.
%NGROK% http --url=%DOMAIN% 8080
pause
