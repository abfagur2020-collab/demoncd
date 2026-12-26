@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist dist call npm run build
start "" http://127.0.0.1:5179/
call npm run preview
