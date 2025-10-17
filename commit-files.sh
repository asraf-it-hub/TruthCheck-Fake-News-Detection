#!/bin/bash

# Script to help commit all project files to version control

echo "==========================================="
echo "TruthCheck Project - Commit Helper"
echo "==========================================="

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "Error: Git is not installed. Please install Git before proceeding."
    exit 1
fi

# Check if we're in a git repository
if [[ ! -d .git ]]; then
    echo "No git repository found. Initializing a new repository..."
    git init
fi

echo "Adding all files to staging area..."
git add .

echo "Checking git status..."
git status

echo ""
echo "To complete the commit, run the following command:"
echo "git commit -m \"Complete TruthCheck fake news detection system implementation\""
echo ""
echo "Then to push to a remote repository:"
echo "git remote add origin <your-repository-url>"
echo "git push -u origin main"
echo ""

echo "==========================================="
echo "Files have been added to staging area"
echo "==========================================="
