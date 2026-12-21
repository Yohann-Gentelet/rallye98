@echo off
setlocal
title Rallye 98 - Force feedback
set "PYSDL2_DLL_PATH=%~dp0runtime"
if not exist "%~dp0runtime\python.exe" (
  echo Use Extract All on the Rallye 98 ZIP before running Start Windows.cmd.
  pause
  exit /b 1
)
"%~dp0runtime\python.exe" -B -u "%~dp0wheel.py" --website
if errorlevel 1 pause
