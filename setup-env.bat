@echo off
REM Environment Variables Configurator for Vercel Deployment (Windows)

echo ==========================================
echo 🔐 Vercel Environment Variables Setup
echo ==========================================
echo.

REM Backend configuration
echo 📡 BACKEND CONFIGURATION
echo Enter your backend environment variables:
echo.

set /p MONGO_URI="MongoDB URI (press Enter to use existing): "
set /p JWT_SECRET="JWT Secret (min 32 chars): "
set /p FRONTEND_URL="Frontend URL (e.g., https://app.vercel.app): "
set /p EMAIL_USER="SMTP Email User: "
set /p EMAIL_PASS="SMTP Email Password (app password): "

REM Create backend .env.production
(
  echo PORT=5000
  echo MONGO_URI=%MONGO_URI%
  echo JWT_SECRET=%JWT_SECRET%
  echo NODE_ENV=production
  echo ACCESS_TOKEN_TTL=15m
  echo FRONTEND_URL=%FRONTEND_URL%
  echo ALLOW_PUBLIC_SIGNUP=true
  echo SMTP_HOST=smtp.gmail.com
  echo SMTP_PORT=587
  echo SMTP_SECURE=false
  echo EMAIL_USER=%EMAIL_USER%
  echo EMAIL_PASS=%EMAIL_PASS%
  echo SMTP_FROM=Stock SaaS ^<%EMAIL_USER%^>
  echo LOW_STOCK_ALERTS_ENABLED=true
  echo LOW_STOCK_CRON=0 */6 * * *
) > backend\.env.production

echo ✅ Backend .env.production created
echo.

REM Frontend configuration
echo 🎨 FRONTEND CONFIGURATION
set /p BACKEND_URL="Backend API URL (e.g., https://api.vercel.app/api/v1): "

(
  echo VITE_API_URL=%BACKEND_URL%
) > frontend\.env.production

echo ✅ Frontend .env.production created
echo.

echo ==========================================
echo ✅ Environment files created!
echo ==========================================
echo.
echo 📝 Copy these values to Vercel Dashboard:
echo.
echo Backend Variables:
echo - MONGO_URI: %MONGO_URI%
echo - JWT_SECRET: ***
echo - FRONTEND_URL: %FRONTEND_URL%
echo - EMAIL_USER: %EMAIL_USER%
echo - EMAIL_PASS: ***
echo.
echo Frontend Variables:
echo - VITE_API_URL: %BACKEND_URL%
echo.
