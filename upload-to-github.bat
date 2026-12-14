@echo off
echo ============================================
echo   KUSTOM KOATS - GitHub Upload Script
echo ============================================
echo.

echo [1/5] Checking for sensitive files...
git status | findstr /C:".env" >nul
if %errorlevel% == 0 (
    echo WARNING: .env files detected! Please remove them from tracking.
    pause
    exit /b 1
)
echo ✓ No .env files detected

echo.
echo [2/5] Staging all changes...
git add -A
if %errorlevel% neq 0 (
    echo ERROR: Failed to stage changes
    pause
    exit /b 1
)
echo ✓ Changes staged

echo.
echo [3/5] Creating commit...
set /p commit_message="Enter commit message (or press Enter for default): "
if "%commit_message%"=="" (
    set commit_message=feat: Update product features, routing, banners, and email system
)
git commit -m "%commit_message%"
if %errorlevel% neq 0 (
    echo ERROR: Failed to create commit
    pause
    exit /b 1
)
echo ✓ Commit created

echo.
echo [4/5] Checking current branch...
for /f "tokens=*" %%a in ('git branch --show-current') do set current_branch=%%a
echo Current branch: %current_branch%

echo.
echo [5/5] Pushing to GitHub...
git push origin %current_branch%
if %errorlevel% neq 0 (
    echo ERROR: Failed to push to GitHub
    echo.
    echo Possible reasons:
    echo - Remote repository not configured
    echo - Authentication failed
    echo - Network issues
    echo.
    echo Try running: git push -u origin %current_branch%
    pause
    exit /b 1
)

echo.
echo ============================================
echo   ✓ Successfully uploaded to GitHub!
echo ============================================
echo.
echo Branch: %current_branch%
echo Commit: %commit_message%
echo.
pause
