@echo off
title Mua Hoa Cuoi
cd /d "%~dp0"
where node >nul 2>nul || (echo Chua co Node.js. Tai ban LTS tai https://nodejs.org roi chay lai. & pause & exit /b 1)
if not exist node_modules call npm install || (pause & exit /b 1)
start "" http://localhost:3000
node server.js
pause
