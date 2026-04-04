@echo off
REM Vercel Deployment Script for Windows
REM This script helps prepare your project for Vercel deployment

echo 🚀 Vercel Deployment Setup
echo ==========================

REM Check if git is initialized
if not exist .git (
    echo ❌ Git repository not found
    echo 📝 Initializing git repository...
    git init
    git add .
    git commit -m "Initial commit for Vercel deployment"
    echo ✅ Git repository initialized
) else (
    echo ✅ Git repository found
)

REM Check if .gitignore exists
if not exist .gitignore (
    echo 📝 Creating .gitignore...
    (
        echo node_modules/
        echo .env
        echo .env.local
        echo .env.*.local
        echo dist/
        echo build/
        echo .DS_Store
        echo *.log
    ) > .gitignore
    echo ✅ .gitignore created
)

REM Install dependencies
echo.
echo 📦 Installing dependencies...
cd backend
call npm install
cd ..
cd frontend
call npm install
cd ..
echo ✅ Dependencies installed

echo.
echo 🎯 Next Steps:
echo 1. Create a GitHub repository
echo 2. Push your code: git push origin main
echo 3. Go to https://vercel.com/new
echo 4. Connect your GitHub repository
echo 5. Deploy backend and frontend as separate projects
echo 6. Set environment variables in Vercel dashboard
echo 7. Update FRONTEND_URL and VITE_API_URL after deployment
echo.
echo 📖 See DEPLOYMENT.md for detailed instructions
