@echo off
title BeeBop Dev Server

echo ============================================
echo         BeeBop - Project Launcher
echo ============================================
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Download it from https://nodejs.org
    pause
    exit /b 1
)

:: Check if .env.local exists, if not copy from example
if not exist ".env.local" (
    if exist ".env.local.example" (
        copy ".env.local.example" ".env.local" >nul
        echo [SETUP] Created .env.local from example.
        echo.
        echo !! IMPORTANT !!
        echo Open .env.local and fill in your API keys:
        echo   - Supabase URL + keys
        echo   - OpenAI API key
        echo   - Paystack keys (optional)
        echo   - Termii / Twilio keys (optional)
        echo   - Admin secret
        echo.
        echo Edit the file, save it, then run this script again.
        echo.
        start notepad ".env.local"
        pause
        exit /b 0
    ) else (
        echo [ERROR] .env.local.example not found.
        pause
        exit /b 1
    )
)

:: Install dependencies if node_modules is missing
if not exist "node_modules" (
    echo [SETUP] Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
    echo.
)

:: Start the dev server
echo [START] Launching Next.js dev server...
echo.
echo   Chat UI:    http://localhost:3000
echo   Admin:      http://localhost:3000/admin
echo.
echo   Press Ctrl+C to stop the server.
echo ============================================
echo.
call npm run dev
