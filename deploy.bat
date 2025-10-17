@echo off
REM TruthCheck Deployment Script for Windows
REM This script helps deploy the TruthCheck fake news detection system on Windows

echo ===========================================
echo TruthCheck Fake News Detection System
echo Windows Deployment Script
echo ===========================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed. Please install Node.js before proceeding.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: npm is not installed. Please install Node.js (which includes npm) before proceeding.
    pause
    exit /b 1
)

REM Set default environment
set ENVIRONMENT=dev
set ACTION=build_and_start

REM Parse command line arguments
:parse_args
if "%1"=="" goto execute
if "%1"=="--env" (
    set ENVIRONMENT=%2
    shift
    shift
    goto parse_args
)
if "%1"=="--build" (
    set ACTION=build
    shift
    goto parse_args
)
if "%1"=="--start" (
    set ACTION=start
    shift
    goto parse_args
)
if "%1"=="--stop" (
    set ACTION=stop
    shift
    goto parse_args
)
if "%1"=="--restart" (
    set ACTION=restart
    shift
    goto parse_args
)
shift
goto parse_args

:execute
echo Environment: %ENVIRONMENT%

REM Validate environment
if "%ENVIRONMENT%" neq "dev" if "%ENVIRONMENT%" neq "staging" if "%ENVIRONMENT%" neq "prod" (
    echo Error: Invalid environment. Use dev, staging, or prod.
    pause
    exit /b 1
)

REM Function to build the application
:build_app
echo Building TruthCheck application...

REM Install dependencies
echo Installing dependencies...
npm install

REM Create .env file if it doesn't exist
if not exist .env (
    echo Creating .env file with default values...
    echo # API Keys for TruthCheck Fake News Detection System> .env
    echo # Copy this file to .env and add your actual API keys>> .env
    echo.>> .env
    echo GUARDIAN_API_KEY=your_guardian_api_key_here>> .env
    echo NEWSAPI_API_KEY=your_newsapi_api_key_here>> .env
    echo MEDIASTACK_API_KEY=your_mediastack_api_key_here>> .env
    echo AYLIEN_API_KEY=your_aylien_api_key_here>> .env
    echo REDDIT_API_KEY=your_reddit_api_key_here>> .env
    echo.>> .env
    echo # Server Configuration>> .env
    echo PORT=3002>> .env
    echo NODE_ENV=%ENVIRONMENT%>> .env
    echo Please update the .env file with your actual API keys.
)

echo Build completed successfully!
goto :eof

REM Function to start the application
:start_app
echo Starting TruthCheck application in %ENVIRONMENT% mode...

REM Set environment variable
set NODE_ENV=%ENVIRONMENT%

REM Start the application based on environment
if "%ENVIRONMENT%"=="prod" (
    echo Starting in production mode...
    REM For production, we would typically use a process manager like PM2
    REM For now, we'll just start the app directly
    start "TruthCheck Server" cmd /c "node server.js"
) else (
    echo Starting in development mode...
    start "TruthCheck Server" cmd /c "node server.js"
)

echo Application started successfully!
echo Visit http://localhost:3002 to access TruthCheck.
goto :eof

REM Function to stop the application
:stop_app
echo Stopping TruthCheck application...

REM For Windows, we'll need to find and kill the node process
taskkill /f /im node.exe 2>nul
if %errorlevel% equ 0 (
    echo Application stopped.
) else (
    echo No running TruthCheck processes found.
)
goto :eof

REM Function to restart the application
:restart_app
call :stop_app
timeout /t 2 /nobreak >nul
call :start_app
goto :eof

REM Execute the requested action
if "%ACTION%"=="build" (
    call :build_app
) else if "%ACTION%"=="start" (
    call :start_app
) else if "%ACTION%"=="stop" (
    call :stop_app
) else if "%ACTION%"=="restart" (
    call :restart_app
) else (
    echo No specific action requested. Building and starting application...
    call :build_app
    call :start_app
)

echo ===========================================
echo Deployment completed!
echo ===========================================

pause
