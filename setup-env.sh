#!/bin/bash

# Environment Variables Configurator for Vercel Deployment
# This script helps you set up environment variables for both frontend and backend

echo "=========================================="
echo "🔐 Vercel Environment Variables Setup"
echo "=========================================="
echo ""

# Backend configuration
echo "📡 BACKEND CONFIGURATION"
echo "Enter your backend environment variables:"
echo ""

read -p "MongoDB URI (press Enter to use existing): " MONGO_URI
read -p "JWT Secret (min 32 chars): " JWT_SECRET
read -p "Frontend URL (e.g., https://app.vercel.app): " FRONTEND_URL
read -p "SMTP Email User: " EMAIL_USER
read -p "SMTP Email Password (app password): " EMAIL_PASS

# Create backend .env.production
cat > backend/.env.production << EOF
PORT=5000
MONGO_URI=${MONGO_URI:-mongodb+srv://marium142005_db_user:wnMIaayYPd8Ttv4L@cluster0.cjjqbuy.mongodb.net/}
JWT_SECRET=${JWT_SECRET:-your_very_strong_secret_key_here}
NODE_ENV=production
ACCESS_TOKEN_TTL=15m
FRONTEND_URL=${FRONTEND_URL:-https://your-frontend-domain.vercel.app}
ALLOW_PUBLIC_SIGNUP=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
EMAIL_USER=${EMAIL_USER:-marium142005@gmail.com}
EMAIL_PASS=${EMAIL_PASS:-your_app_password}
SMTP_FROM=Stock SaaS <${EMAIL_USER:-marium142005@gmail.com}>
LOW_STOCK_ALERTS_ENABLED=true
LOW_STOCK_CRON=0 */6 * * *
EOF

echo "✅ Backend .env.production created"
echo ""

# Frontend configuration
echo "🎨 FRONTEND CONFIGURATION"
read -p "Backend API URL (e.g., https://api.vercel.app/api/v1): " BACKEND_URL

cat > frontend/.env.production << EOF
VITE_API_URL=${BACKEND_URL:-https://your-api-domain.vercel.app/api/v1}
EOF

echo "✅ Frontend .env.production created"
echo ""

echo "=========================================="
echo "✅ Environment files created!"
echo "=========================================="
echo ""
echo "📝 Copy these values to Vercel Dashboard:"
echo ""
echo "Backend Variables:"
echo "- MONGO_URI: ${MONGO_URI:-mongodb+srv://...}"
echo "- JWT_SECRET: ${JWT_SECRET:-***}"
echo "- FRONTEND_URL: ${FRONTEND_URL:-https://...}"
echo "- EMAIL_USER: ${EMAIL_USER:-***}"
echo "- EMAIL_PASS: ${EMAIL_PASS:-***}"
echo ""
echo "Frontend Variables:"
echo "- VITE_API_URL: ${BACKEND_URL:-https://...}"
echo ""
