# ✅ Pre-Deployment Checklist

Use this checklist to ensure everything is ready before deploying to Vercel.

## 🔧 Code Setup

- [ ] Git repository initialized: `git status` shows no errors
- [ ] `.gitignore` file exists and configured
- [ ] `backend/api/[[...slug]].js` file exists (serverless handler)
- [ ] `vercel.json` file exists in project root
- [ ] `.vercelignore` file exists

## 📦 Dependencies

- [ ] Run `cd backend && npm install` - no errors
- [ ] Run `cd frontend && npm install` - no errors
- [ ] `backend/package.json` has all required dependencies
- [ ] `frontend/package.json` has all required dependencies

## 🔐 Environment Variables - Backend

Backend needs these variables in Vercel:
```
⬜ MONGO_URI
⬜ JWT_SECRET
⬜ NODE_ENV=production
⬜ ACCESS_TOKEN_TTL=15m
⬜ FRONTEND_URL
⬜ ALLOW_PUBLIC_SIGNUP=true
⬜ SMTP_HOST=smtp.gmail.com
⬜ SMTP_PORT=587
⬜ SMTP_SECURE=false
⬜ EMAIL_USER
⬜ EMAIL_PASS
⬜ SMTP_FROM
⬜ LOW_STOCK_ALERTS_ENABLED=true
⬜ LOW_STOCK_CRON=0 */6 * * *
```

### Check Backend Environment:
- [ ] `.env` file has all required variables
- [ ] MongoDB URI is valid and accessible
- [ ] JWT_SECRET is at least 32 characters
- [ ] Email credentials are valid (Gmail app password if using Gmail)

## 🎨 Environment Variables - Frontend

Frontend needs these variables in Vercel:
```
⬜ VITE_API_URL (set to your deployed backend URL)
```

### Check Frontend Environment:
- [ ] `frontend/.env` has VITE_API_URL (for local development)
- [ ] Frontend API service uses `import.meta.env.VITE_API_URL`
- [ ] Check: `frontend/src/services/api.js` has the environment variable logic

## ✅ Code Quality

- [ ] No TypeErrors or ESLint errors: `npm run lint` (if configured)
- [ ] Backend models export correctly
- [ ] Frontend components render without errors
- [ ] All imports are correct (no missing files)

## 🌐 GitHub Setup

- [ ] Repository is pushed to GitHub
- [ ] Main branch is up to date: `git log --oneline -5`
- [ ] No uncommitted changes: `git status` shows clean
- [ ] `.env` files are in `.gitignore` (not committed)

## 🚀 Vercel Account Setup

- [ ] Vercel account created at https://vercel.com
- [ ] GitHub account connected to Vercel
- [ ] Can see your repository in Vercel dashboard

## 📋 Deployment Configuration

Backend (`backend/`):
- [ ] Framework: `Other`
- [ ] Build Command: `npm install`
- [ ] Output Directory: (leave empty)
- [ ] Install Command: `npm install`
- [ ] Root Directory: `backend` (if using monorepo)

Frontend (`frontend/`):
- [ ] Framework: `React`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `dist`
- [ ] Install Command: `npm install`
- [ ] Root Directory: `frontend` (if using monorepo)

## 🔗 Integration Points

- [ ] Backend CORS allows frontend domain
- [ ] Frontend API URL points to backend
- [ ] Both use `withCredentials: true` for cookies
- [ ] CSRF protection is configured

## 📱 Data Validation

- [ ] MongoDB connection is working
- [ ] Collections are created (Users, Tenants, Products, Sales, etc.)
- [ ] Sample data exists for testing (optional)

## 🧪 Local Testing Before Deploy

Run these before deploying:
```bash
# Test backend locally
cd backend
npm run dev
# Visit: http://localhost:5000/api/v1/health

# In another terminal, test frontend locally
cd frontend
npm run dev
# Visit: http://localhost:5173
# Try logging in/creating a business
```

- [ ] Backend health endpoint returns `{"data":{"status":"ok","message":"API is healthy"}}`
- [ ] Frontend loads without errors
- [ ] Frontend can communicate with backend
- [ ] Login functionality works
- [ ] Creating a business/product works
- [ ] Data is saved to MongoDB

## 🚀 Deployment Steps Before Clicking Deploy

- [ ] Read QUICKSTART_VERCEL.md
- [ ] Have backend environment variables ready (copy from .env)
- [ ] Have frontend VITE_API_URL ready
- [ ] Know your desired project names (e.g., my-app-api, my-app-frontend)

## 📊 Post-Deployment Verification

After deployment is complete:
- [ ] Backend: `curl https://your-backend-url/api/v1/health`
- [ ] Frontend loads at `https://your-frontend-url`
- [ ] Frontend can reach backend (no CORS errors in console)
- [ ] Can log in with a test account
- [ ] Can create/update business and products
- [ ] Swagger API docs available at `https://your-backend-url/api/v1/docs`

## 🔑 Security Verification

- [ ] JWT tokens are not exposed in logs
- [ ] Environment variables never committed to git
- [ ] HTTPS is enabled (automatic on Vercel)
- [ ] CORS is restricted to your frontend domain
- [ ] CSRF protection is active
- [ ] Rate limiting is working (try rapid login attempts)

## 🔗 Custom Domain Setup (Optional)

- [ ] Domain purchased and registered
- [ ] DNS records updated according to Vercel instructions
- [ ] SSL certificate issued (automatic via Vercel)
- [ ] FRONTEND_URL updated in backend environment variables
- [ ] Frontend redeployed with updated VITE_API_URL

## 📞 Support & Monitoring

- [ ] Vercel account set up for log monitoring
- [ ] MongoDB Atlas set up for database monitoring
- [ ] Email alerts configured (optional)
- [ ] Error tracking configured (optional)
- [ ] Performance monitored after deployment

---

## 🎯 Final Checklist Before Go-Live

- [ ] All checkboxes above are checked
- [ ] Tested the complete user journey locally
- [ ] All environment variables are correct
- [ ] Database backups are in place
- [ ] Documentation is updated
- [ ] Team is notified of deployment
- [ ] Monitoring is active
- [ ] Rollback plan is in place (just redeploy previous version)

**Status**: Ready to Deploy ✅

---

**Need Help?** See:
- `QUICKSTART_VERCEL.md` - Quick deployment guide
- `DEPLOYMENT.md` - Detailed deployment guide
- `README.md` - Project overview
