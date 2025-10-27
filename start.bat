@echo off
echo Starting ChatBox Application...
echo.

echo Installing backend dependencies...
cd backend
call npm install

echo.
echo Installing frontend dependencies...
cd ../frontend
call npm install

echo.
echo ========================================
echo Setup complete! Starting servers...
echo ========================================
echo.

start "Backend Server" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak
start "Frontend Server" cmd /k "cd frontend && npm start"

echo.
echo Both servers are starting in separate windows.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause

