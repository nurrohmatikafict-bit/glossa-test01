@echo off
title Stop Glossa Server
cd /d "%~dp0"

call server.bat stop

echo.
pause
