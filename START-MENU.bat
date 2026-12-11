@echo off
cd /d "%~dp0"
title Baba Sultan QR Menu - Local Preview
where powershell.exe >nul 2>nul
if errorlevel 1 (
  echo Windows PowerShell was not found. This launcher needs PowerShell.
  pause
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0START-MENU.ps1"
