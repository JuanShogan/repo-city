@echo off
rem ============================================================
rem  Push REPO CITY to GitHub (pure ASCII for Windows cmd safety)
rem ============================================================

chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo.
echo  ============================================
echo   REPO CITY // Push to GitHub
echo  ============================================
echo.

if not exist ".git" (
    echo  [ERROR] Not a git repository: %~dp0
    pause
    exit /b 1
)

set "CUR="
for /f "delims=" %%i in ('git remote get-url origin 2^>nul') do set "CUR=%%i"

if defined CUR (
    echo  Current remote: !CUR!
    echo.
    set /p "NEWURL=Press ENTER to keep it, or paste a NEW repo URL: "
) else (
    echo  No remote configured yet.
    echo  Create an empty repo at: https://github.com/new
    echo  Example URL: https://github.com/JuanShogan/repo-city.git
    echo.
    set /p "NEWURL=Repo URL: "
)

if not "!NEWURL!"=="" (
    git remote remove origin >nul 2>&1
    git remote add origin "!NEWURL!"
    echo  Remote set to: !NEWURL!
    echo.
) else if not defined CUR (
    echo  [ERROR] No URL given. Aborted.
    pause
    exit /b 1
)

git status --short
echo.
echo  --- Pushing main branch to GitHub ---
git push -u origin main
set "RC=%ERRORLEVEL%"
echo.

if "%RC%"=="0" (
    echo  [DONE] Pushed successfully! Refresh your GitHub repo page.
) else (
    echo  [FAILED] Exit code %RC%.
    echo  Make sure the empty repo exists on GitHub and GCM login succeeded.
)

echo.
pause
endlocal
exit /b %RC%
