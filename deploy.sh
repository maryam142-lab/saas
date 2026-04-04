#!/bin/bash

# Vercel Deployment Script
# This script helps prepare your project for Vercel deployment

echo "🚀 Vercel Deployment Setup"
echo "=========================="

# Check if git is initialized
if [ ! -d .git ]; then
    echo "❌ Git repository not found"
    echo "📝 Initializing git repository..."
    git init
    git add .
    git commit -m "Initial commit for Vercel deployment"
    echo "✅ Git repository initialized"
else
    echo "✅ Git repository found"
fi

# Check if .gitignore exists
if [ ! -f .gitignore ]; then
    echo "📝 Creating .gitignore..."
    cat > .gitignore << EOF
node_modules/
.env
.env.local
.env.*.local
dist/
build/
.DS_Store
*.log
EOF
    echo "✅ .gitignore created"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
echo "✅ Dependencies installed"

echo ""
echo "🎯 Next Steps:"
echo "1. Create a GitHub repository"
echo "2. Push your code: git push origin main"
echo "3. Go to https://vercel.com/new"
echo "4. Connect your GitHub repository"
echo "5. Deploy backend and frontend as separate projects"
echo "6. Set environment variables in Vercel dashboard"
echo "7. Update FRONTEND_URL and VITE_API_URL after deployment"
echo ""
echo "📖 See DEPLOYMENT.md for detailed instructions"
