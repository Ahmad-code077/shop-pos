@echo off
rem One-time setup, and again after every update. Needs Node.js 22 or newer.
cd /d "%~dp0"
node scripts\shop.mjs setup
pause
