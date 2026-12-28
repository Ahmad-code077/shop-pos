@echo off
rem Starts the shop app. Keep this window open while the shop is working.
cd /d "%~dp0"
node scripts\shop.mjs
if errorlevel 1 pause
