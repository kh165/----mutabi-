 @echo off
 set PORT=5173
 echo Checking if Vite dev server is running on port %PORT%
 curl -s http://localhost:%PORT%/health 2>nul
 if %errorlevel% equ 0 (
   echo Server is running
 ) else (
   echo Server is not running on port %PORT%
   echo Available ports to try:
   curl -s http://localhost:3000/health 2>nul && echo "Port 3000" || echo "Port 3000 not running"
   curl -s http://localhost:5173/health 2>nul && echo "Port 5173" || echo "Port 5173 not running"
   curl -s http://localhost:4173/health 2>nul && echo "Port 4173" || echo "Port 4173 not running"
 )
 pause
