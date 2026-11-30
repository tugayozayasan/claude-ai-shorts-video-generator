@echo off
rem Double-click to start (Windows). Cift tikla baslat (Windows).
cd /d "%~dp0"
title AI Shorts Video Generator
echo AI Shorts Video Generator
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found - installing with winget... / Node.js yok - winget ile kuruluyor...
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  if errorlevel 1 start "" "https://nodejs.org/en/download"
  echo Close this window and double-click start-windows.bat again. / Pencereyi kapatip tekrar cift tikla.
  pause
  exit /b 1
)
if not exist node_modules node scripts\setup.mjs
if not exist config.json node scripts\setup.mjs
start "" "http://localhost:4747/#setup"
echo Panel: http://localhost:4747  (close this window to stop / durdurmak icin pencereyi kapat)
node server.mjs
