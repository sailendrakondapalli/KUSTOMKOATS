@echo off
REM ================================================================
REM AUTOMATED PAYMENT FIX DEPLOYMENT
REM This script deploys the verify-razorpay-payment Edge Function
REM ================================================================

echo.
echo ================================================================
echo PAYMENT FIX DEPLOYMENT SCRIPT
echo ================================================================
echo.

REM Check if Supabase CLI is installed
supabase --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Supabase CLI not found!
    echo.
    echo Installing Supabase CLI globally...
    call npm install -g supabase
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install Supabase CLI
        echo Please install Node.js first from: https://nodejs.org/
        pause
        exit /b 1
    )
)

echo [OK] Supabase CLI is installed
echo.

REM Navigate to project directory
cd /d "c:\Users\saile\Desktop\huhu\KUSTOMKOATS"
echo [INFO] Working directory: %CD%
echo.

REM Check if Edge Function exists
if not exist "supabase\functions\verify-razorpay-payment\index.ts" (
    echo [ERROR] Edge Function not found at: supabase\functions\verify-razorpay-payment\index.ts
    pause
    exit /b 1
)

echo [OK] Edge Function file exists
echo.

REM Login to Supabase
echo ================================================================
echo STEP 1: Login to Supabase
echo ================================================================
echo This will open your browser for authentication...
echo.
call supabase login
if %errorlevel% neq 0 (
    echo [ERROR] Supabase login failed
    pause
    exit /b 1
)
echo [OK] Logged in successfully
echo.

REM Ask for project reference
echo ================================================================
echo STEP 2: Link to your Supabase project
echo ================================================================
echo.
echo To find your Project Reference ID:
echo 1. Go to: https://supabase.com/dashboard
echo 2. Select your project
echo 3. Settings → General → Reference ID
echo.
set /p PROJECT_REF="Enter your Project Reference ID: "

if "%PROJECT_REF%"=="" (
    echo [ERROR] Project Reference ID is required
    pause
    exit /b 1
)

echo.
echo Linking to project: %PROJECT_REF%
call supabase link --project-ref %PROJECT_REF%
if %errorlevel% neq 0 (
    echo [ERROR] Failed to link project
    pause
    exit /b 1
)
echo [OK] Project linked successfully
echo.

REM Deploy Edge Function
echo ================================================================
echo STEP 3: Deploy Edge Function
echo ================================================================
echo.
call supabase functions deploy verify-razorpay-payment
if %errorlevel% neq 0 (
    echo [ERROR] Edge Function deployment failed
    pause
    exit /b 1
)
echo [OK] Edge Function deployed successfully
echo.

REM Ask for Razorpay secret
echo ================================================================
echo STEP 4: Set Razorpay Secret
echo ================================================================
echo.
echo To find your Razorpay Key Secret:
echo 1. Go to: https://dashboard.razorpay.com/
echo 2. Settings → API Keys → Key Secret
echo.
set /p RAZORPAY_SECRET="Enter your Razorpay Key Secret: "

if "%RAZORPAY_SECRET%"=="" (
    echo [ERROR] Razorpay Key Secret is required
    pause
    exit /b 1
)

echo.
echo Setting Razorpay secret...
call supabase secrets set RAZORPAY_KEY_SECRET=%RAZORPAY_SECRET%
if %errorlevel% neq 0 (
    echo [ERROR] Failed to set Razorpay secret
    pause
    exit /b 1
)
echo [OK] Razorpay secret set successfully
echo.

REM Verify deployment
echo ================================================================
echo STEP 5: Verify Deployment
echo ================================================================
echo.
echo Checking secrets...
call supabase secrets list
echo.

echo ================================================================
echo ✅ DEPLOYMENT COMPLETE!
echo ================================================================
echo.
echo Next steps:
echo 1. Fix your stuck payment - Run: FIX_STUCK_PAYMENT_CORRECT.sql
echo 2. Test new payment on your website
echo 3. Payment should work without errors now!
echo.
echo For detailed instructions, see: URGENT_FIX_PAYMENT_NOW.md
echo.
pause
