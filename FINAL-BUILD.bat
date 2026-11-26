 @echo off
 cd C:\Users\khali\OneDrive\Desktop\----mutabi-
 echo.
 echo ==========================================
 echo  FINAL BUILD - mutabi Project
 echo ==========================================
 echo.
 echo 1. Running npm run build...
 echo.
 npm run build 2>&1 > build-output.txt
 echo.
 echo 2. Checking build result...
 find "error" build-output.txt > nul
 if %errorlevel% equ 0 (
   echo.
   echo ✅ BUILD SUCCESSFUL - No errors found
 ) else (
   echo.
   echo ❌ BUILD FAILED - Errors found
   echo.
   echo View full output in: build-output.txt
 )
 echo.
 echo 3. Build status summary:
 find "vite v" build-output.txt | head -1
 echo.
 echo ==========================================
 pause
