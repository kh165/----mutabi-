 @echo off
 set PORT=5173
 cd C:\Users\khali\OneDrive\Desktop\----mutabi-
 echo Starting Vite dev server on port %PORT%
 npm run dev -- --port %PORT%
 echo Opening browser...
 start http://localhost:%PORT%
 pause
