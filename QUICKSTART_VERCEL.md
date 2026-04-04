# 🚀 Quick Deployment Guide - Vercel

## Prerequisites Before Deploying

You need:
- ✅ GitHub account with your code pushed
- ✅ Vercel account (free at vercel.com)
- ✅ MongoDB Atlas database (already set up)

## 5-Minute Deployment Steps

### Step 1: Push to GitHub
```bash
git add .
git commit -m "Ready for Vercel deployment"
git push origin main
```

### Step 2: Deploy Backend API

1. Go to **https://vercel.com/new**
2. Click **"Add GitHub Org or Personal Account"**
3. Authorize and select your repository
4. Click **"Import"**
5. Configure:
   - **Project Name**: `your-app-api`
   - **Framework**: `Other`
   - **Root Directory**: Select `backend`
   - **Build Command**: `npm install`
   - **Install Command**: `npm install`
6. Click **"Deploy"**

**After Deployment:**
- Copy your backend URL (e.g., `https://your-app-api.vercel.app`)
- Test it: `https://your-app-api.vercel.app/api/v1/health`

### Step 3: Set Backend Environment Variables

1. In Vercel Dashboard → Select your backend project
2. Go to **Settings** → **Environment Variables**
3. Add these variables:

```
MONGO_URI=mongodb+srv://marium142005_db_user:wnMIaayYPd8Ttv4L@cluster0.cjjqbuy.mongodb.net/saas_db
JWT_SECRET=your_very_strong_secret_key_here
NODE_ENV=production
ACCESS_TOKEN_TTL=15m
FRONTEND_URL=https://your-app-frontend.vercel.app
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

### Step 4: Deploy Frontend

1. Go to **https://vercel.com/new** again
2. Select the same repository
3. Configure:
   - **Project Name**: `your-app-frontend`
   - **Framework**: `React`
   - **Root Directory**: Select `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **"Deploy"**

**After Deployment:**
- Copy your frontend URL (e.g., `https://your-app-frontend.vercel.app`)

### Step 5: Set Frontend Environment Variables

1. In Vercel Dashboard → Select your frontend project
2. Go to **Settings** → **Environment Variables**
3. Add:
```
VITE_API_URL=https://your-app-api.vercel.app/api/v1
```

### Step 6: Redeploy Frontend

1. Go to **Deployments** tab
2. Select the latest deployment
3. Click **⋮ (menu)** → **"Redeploy"**

## ✅ Verify Deployment

### Test Backend API
```bash
curl https://your-app-api.vercel.app/api/v1/health
```

Should return:
```json
{
  "data": {
    "status": "ok",
    "message": "API is healthy"
  }
}
```

### Test Frontend
- Visit `https://your-app-frontend.vercel.app`
- Try logging in or creating a business
- Verify data is being saved

## 🔗 Connect Your Domains

In Vercel Dashboard:
1. Go to your project
2. Settings → **Domains**
3. Add your custom domain
4. Follow DNS setup instructions

## ⚠️ Important Notes

- **MongoDB Connection**: Uses connection pooling, works fine with serverless
- **CORS**: Backend must know frontend URL (`FRONTEND_URL` env var)
- **Credentials**: Set `withCredentials: true` in frontend API calls ✅ (already done)
- **Email**: Requires valid SMTP credentials (Gmail app password recommended)

## 🐛 Troubleshooting

### Backend API returns 500
- Check Vercel logs: Dashboard → Deployments → Click deployment → Logs
- Verify all environment variables are set
- Check MongoDB connection string

### Frontend can't connect to backend
- Verify `VITE_API_URL` is set correctly
- Check that backend `FRONTEND_URL` matches your frontend domain
- Look for CORS errors in browser console (F12)

### Session/Login not working
- Ensure `FRONTEND_URL` in backend matches your frontend domain exactly
- Check browser Storage → Cookies for JWT and refresh token

## 📈 Next Steps

1. Monitor deployment in Vercel Dashboard
2. Set up Vercel alerts for failed builds
3. Keep dependencies updated
4. Monitor MongoDB usage in MongoDB Atlas
5. Test all features in production

## 📚 Full Deployment Guide

See `DEPLOYMENT.md` for detailed information about:
- Project structure
- Environment variables
- Troubleshooting
- Custom domains
- Monitoring

## 🆘 Need Help?

- Vercel Docs: https://vercel.com/docs
- MongoDB Atlas: https://docs.atlas.mongodb.com
- React: https://react.dev
