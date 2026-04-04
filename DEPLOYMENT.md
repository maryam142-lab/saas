# Vercel Deployment Guide

This guide explains how to deploy the SaaS application on Vercel (both frontend and backend).

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Account**: Push your code to GitHub
3. **MongoDB Atlas**: Set up a MongoDB database (already configured: `mongodb+srv://...`)
4. **Environment Variables**: Prepare all required environment variables

## Project Structure for Vercel

```
project-root/
├── backend/
│   ├── api/
│   │   └── [[...slug]].js          # Serverless function handler
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── middleware/
│   ├── package.json
│   ├── server.js                   # Local development only
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
├── vercel.json
└── .vercelignore
```

## Step 1: Prepare Your Code

### 1.1 Update Environment Variables

**Backend** (`backend/.env`):
```
PORT=5000
MONGO_URI=mongodb+srv://marium142005_db_user:wnMIaayYPd8Ttv4L@cluster0.cjjqbuy.mongodb.net/your_db_name
JWT_SECRET=your_strong_secret_key_here
NODE_ENV=production
ACCESS_TOKEN_TTL=15m
FRONTEND_URL=https://your-frontend-domain.vercel.app
ALLOW_PUBLIC_SIGNUP=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
EMAIL_USER=marium142005@gmail.com
EMAIL_PASS=cqsoxreddsaxqxeg
SMTP_FROM=Stock SaaS <marium142005@gmail.com>
LOW_STOCK_ALERTS_ENABLED=true
LOW_STOCK_CRON=0 */6 * * *
```

**Frontend** (`frontend/.env.production`):
```
VITE_API_URL=https://your-api-domain.vercel.app/api/v1
```

### 1.2 Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

## Step 2: Deploy Backend API on Vercel

### 2.1 Create a Vercel Project for Backend

1. Go to [vercel.com/new](https://vercel.com/new)
2. Connect your GitHub repository
3. Select the project root folder
4. Choose these settings:
   - **Framework Preset**: Other
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Output Directory**: (leave empty)
   - **Install Command**: `npm install`

### 2.2 Configure Environment Variables

In Vercel Dashboard:
1. Go to your backend project
2. Settings → Environment Variables
3. Add all variables from `backend/.env`:
   - `MONGO_URI`
   - `JWT_SECRET`
   - `NODE_ENV=production`
   - `FRONTEND_URL`
   - `ALLOW_PUBLIC_SIGNUP`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`
   - `EMAIL_USER`, `EMAIL_PASS`, `SMTP_FROM`
   - And other variables from `.env`

### 2.3 Deploy Backend

1. Vercel will automatically deploy when you push to GitHub
2. Your backend API will be accessible at: `https://<your-backend-project>.vercel.app`
3. Test the API: `https://<your-backend-project>.vercel.app/api/v1/health`

## Step 3: Deploy Frontend on Vercel

### 3.1 Create a Vercel Project for Frontend

1. Go to [vercel.com/new](https://vercel.com/new)
2. Connect your GitHub repository
3. Select the project root folder
4. Choose these settings:
   - **Framework**: React
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 3.2 Configure Environment Variables

In Vercel Dashboard:
1. Go to your frontend project
2. Settings → Environment Variables
3. Add:
   - `VITE_API_URL=https://<your-backend-project>.vercel.app/api/v1`

### 3.3 Deploy Frontend

1. Vercel will automatically deploy when you push to GitHub
2. Your frontend will be accessible at: `https://<your-frontend-project>.vercel.app`

## Step 4: Connect Frontend to Backend

### 4.1 Update Frontend API Service

Update `frontend/src/services/api.js`:
```javascript
// This will automatically use the environment variable
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const axiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});
```

### 4.2 Update CORS in Backend

Ensure `backend/.env` has the correct `FRONTEND_URL`:
```
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

## Step 5: Testing

### 5.1 Test Backend API
```bash
curl https://your-backend-project.vercel.app/api/v1/health
```

Expected response:
```json
{
  "data": {
    "status": "ok",
    "message": "API is healthy"
  }
}
```

### 5.2 Test Frontend
- Visit `https://your-frontend-project.vercel.app`
- Try logging in and creating a business
- Verify data is being saved and retrieved from MongoDB

## Important Notes

1. **MongoDB Connection**: The connection is persistent across Vercel serverless functions through connection pooling in Mongoose
2. **Low Stock Alerts**: The cron job in the backend runs on schedule; ensure `LOW_STOCK_ALERTS_ENABLED=true`
3. **Email Service**: SMTP configuration is required for email functionality
4. **CSRF Protection**: The backend includes CSRF protection; ensure cookies are properly configured for production
5. **Database Size**: Monitor MongoDB Atlas usage to ensure you stay within free tier limits

## Troubleshooting

### Backend API Not Responding
1. Check Vercel logs: Dashboard → [Project] → Deployments → View
2. Verify environment variables are set correctly
3. Check MongoDB connection string
4. Test MongoDB connection from Vercel with a health endpoint

### Frontend Can't Connect to Backend
1. Verify `VITE_API_URL` environment variable is set correctly
2. Check CORS settings in backend (ensure `FRONTEND_URL` is in environment)
3. Check browser console for CORS errors
4. Verify backend is deployed and healthy

### Session/Cookie Issues
1. Ensure cookies have `sameSite: 'none'` and `secure: true` for production
2. Verify frontend and backend are on same domain or properly configured for cross-origin

## Useful Commands

```bash
# Build frontend
npm run build

# Preview production build locally
npm run preview

# Check backend health
curl https://your-backend-project.vercel.app/api/v1/health

# View logs
# Use Vercel Dashboard → Deployments → View
```

## Domain Setup (Optional)

To use custom domains:
1. In Vercel Dashboard:
   - Settings → Domains
   - Add your custom domain
   - Update DNS records according to Vercel's instructions

2. Update environment variables with custom domain URLs

## Post-Deployment

1. Monitor application performance and logs
2. Set up Vercel alerts for failed deployments
3. Keep dependencies updated
4. Monitor MongoDB usage
5. Test email functionality with real SMTP credentials
