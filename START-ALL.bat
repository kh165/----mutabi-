 @echo off
 cd C:\Users\khali\OneDrive\Desktop\----mutabi-
 echo ==========================================
 echo  Starting Development Server & Build Check
 ==========================================
 echo.
 echo 1. Starting Vite dev server on port 5173...
 echo.
 start "mutabi-dev" cmd /k "npm run dev -- --port 5173"
 echo.
 echo 2. Waiting 5 seconds for server to start...
 timeout /t 5 >nul
 echo.
 echo 3. Opening browser to http://localhost:5173...
 echo.
 echo 4. Verifying build status...
 npm run build 2>&1 | find "error" && echo "BUILD HAS ERRORS" || echo "BUILD SUCCESS"
 echo.
 echo ==========================================
 echo  DEVELOPMENT ENVIRONMENT READY
 echo ==========================================
 pause
