@echo off
echo Starting SIH Jharkhand Innovation Platform...
echo.

start "SIH Backend (FastAPI)" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
start "SIH Frontend (Vite React)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ==================================================
echo Full project application started!
echo Frontend: http://localhost:5173
echo Backend API: http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo ==================================================
