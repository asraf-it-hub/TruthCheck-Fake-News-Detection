#!/bin/bash

# TruthCheck Deployment Script
# This script helps deploy the TruthCheck fake news detection system

set -e  # Exit immediately if a command exits with a non-zero status

echo "==========================================="
echo "TruthCheck Fake News Detection System"
echo "Deployment Script"
echo "==========================================="

# Check if running on a supported platform
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    echo "Windows detected. Please run deploy.bat instead."
    exit 1
fi

# Function to display usage
usage() {
    echo "Usage: $0 [options]"
    echo "Options:"
    echo " -h, --help     Show this help message"
    echo " --env ENV      Set environment (dev|staging|prod) [default: dev]"
    echo " --build        Build the application"
    echo "  --start        Start the application"
    echo " --stop         Stop the application"
    echo "  --restart      Restart the application"
    echo ""
    echo "Examples:"
    echo " $0 --env dev --build    # Build for development"
    echo "  $0 --env prod --start   # Start in production"
    exit 1
}

# Default values
ENVIRONMENT="dev"
ACTION=""

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -h|--help)
            usage
            ;;
        --env)
            ENVIRONMENT="$2"
            shift 2
            ;;
        --build)
            ACTION="build"
            shift
            ;;
        --start)
            ACTION="start"
            shift
            ;;
        --stop)
            ACTION="stop"
            shift
            ;;
        --restart)
            ACTION="restart"
            shift
            ;;
        *)
            echo "Unknown option: $1"
            usage
            ;;
    esac
done

# Validate environment
if [[ "$ENVIRONMENT" != "dev" && "$ENVIRONMENT" != "staging" && "$ENVIRONMENT" != "prod" ]]; then
    echo "Error: Invalid environment. Use dev, staging, or prod."
    exit 1
fi

echo "Environment: $ENVIRONMENT"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js before proceeding."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "Error: npm is not installed. Please install Node.js (which includes npm) before proceeding."
    exit 1
fi

# Function to build the application
build_app() {
    echo "Building TruthCheck application..."
    
    # Install dependencies
    echo "Installing dependencies..."
    npm install
    
    # Create .env file if it doesn't exist
    if [[ ! -f .env ]]; then
        echo "Creating .env file with default values..."
        cat > .env << EOF
# API Keys for TruthCheck Fake News Detection System
# Copy this file to .env and add your actual API keys

GUARDIAN_API_KEY=your_guardian_api_key_here
NEWSAPI_API_KEY=your_newsapi_api_key_here
MEDIASTACK_API_KEY=your_mediastack_api_key_here
AYLIEN_API_KEY=your_aylien_api_key_here
REDDIT_API_KEY=your_reddit_api_key_here

# Server Configuration
PORT=3002
NODE_ENV=$ENVIRONMENT
EOF
        echo "Please update the .env file with your actual API keys."
    fi
    
    echo "Build completed successfully!"
}

# Function to start the application
start_app() {
    echo "Starting TruthCheck application in $ENVIRONMENT mode..."
    
    # Set environment variables
    export NODE_ENV=$ENVIRONMENT
    
    # Start the application based on environment
    if [[ "$ENVIRONMENT" == "prod" ]]; then
        echo "Starting in production mode..."
        pm2 start server.js --name "truthcheck" -- --env $ENVIRONMENT
    else
        echo "Starting in development mode..."
        node server.js &
        echo $! > .pid
    fi
    
    echo "Application started successfully!"
    echo "Visit http://localhost:3002 to access TruthCheck."
}

# Function to stop the application
stop_app() {
    echo "Stopping TruthCheck application..."
    
    if [[ "$ENVIRONMENT" == "prod" ]]; then
        pm2 stop truthcheck
    else
        if [[ -f .pid ]]; then
            PID=$(cat .pid)
            kill $PID
            rm .pid
        fi
    fi
    
    echo "Application stopped."
}

# Function to restart the application
restart_app() {
    stop_app
    sleep 2
    start_app
}

# Execute the requested action
case $ACTION in
    "build")
        build_app
        ;;
    "start")
        start_app
        ;;
    "stop")
        stop_app
        ;;
    "restart")
        restart_app
        ;;
    "")
        echo "No action specified. Building and starting application..."
        build_app
        start_app
        ;;
esac

echo "==========================================="
echo "Deployment completed!"
echo "==========================================="
