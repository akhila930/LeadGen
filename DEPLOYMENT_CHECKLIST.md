# 🚀 Render Deployment Checklist

## ✅ Pre-Deployment Checklist

### Repository Setup
- [ ] Repository is connected to GitHub
- [ ] All code is committed and pushed
- [ ] `render.yaml` file is in root directory
- [ ] `env.example` file is created for reference

### Environment Variables Ready
- [ ] Supabase project URL and keys
- [ ] Google OAuth credentials
- [ ] JWT and session secrets
- [ ] Email configuration (Gmail)
- [ ] Database connection details

### Code Configuration
- [ ] CORS is configured for production URLs
- [ ] Session cookies are configured for production
- [ ] TypeScript compilation is working
- [ ] Build scripts are properly configured

## 🚀 Deployment Steps

### Step 1: Render Setup
1. [ ] Go to [Render Dashboard](https://dashboard.render.com)
2. [ ] Click "New +" → "Blueprint"
3. [ ] Connect GitHub repository
4. [ ] Render will auto-detect `render.yaml`

### Step 2: Environment Variables Configuration

#### Frontend Service
- [ ] `VITE_SUPABASE_URL` = your_supabase_project_url
- [ ] `VITE_SUPABASE_ANON_KEY` = your_supabase_anon_key
- [ ] `VITE_GOOGLE_CLIENT_ID` = your_google_oauth_client_id

#### Backend Service
- [ ] `NODE_ENV` = production
- [ ] `PORT` = 10000
- [ ] `DB_HOST` = your_supabase_db_host
- [ ] `DB_PORT` = 5432
- [ ] `DB_NAME` = postgres
- [ ] `DB_USER` = postgres
- [ ] `DB_PASSWORD` = your_supabase_db_password
- [ ] `JWT_SECRET` = your_jwt_secret_key
- [ ] `SESSION_SECRET` = your_session_secret
- [ ] `GOOGLE_CLIENT_ID` = your_google_oauth_client_id
- [ ] `GOOGLE_CLIENT_SECRET` = your_google_oauth_client_secret
- [ ] `EMAIL_USER` = your_gmail_address
- [ ] `EMAIL_APP_PASSWORD` = your_gmail_app_password
- [ ] `CLIENT_URL` = https://your-frontend-render-url.onrender.com
- [ ] `FRONTEND_URL` = https://your-frontend-render-url.onrender.com

### Step 3: Deploy
- [ ] Monitor build logs for both services
- [ ] Check for any build errors
- [ ] Verify services are running

## 🧪 Post-Deployment Testing

### Health Checks
- [ ] Frontend loads without errors
- [ ] Backend API responds to `/` endpoint
- [ ] Database connection is working

### Feature Testing
- [ ] User registration and login
- [ ] Lead management (CRUD operations)
- [ ] Customer management (CRUD operations)
- [ ] File uploads work
- [ ] Email functionality
- [ ] Real-time updates
- [ ] Dashboard analytics

### Security Testing
- [ ] Authentication works properly
- [ ] Authorization (role-based access) works
- [ ] CORS is properly configured
- [ ] Sensitive data is not exposed

## 🔧 Troubleshooting

### Common Issues
- [ ] Build failures - Check TypeScript compilation
- [ ] Environment variable errors - Verify all variables are set
- [ ] CORS errors - Check CLIENT_URL configuration
- [ ] Database connection errors - Verify Supabase credentials
- [ ] Session issues - Check SESSION_SECRET and cookie settings

### Debug Steps
1. Check Render build logs
2. Verify environment variables
3. Test locally with production environment
4. Check application logs in Render dashboard

## 📊 Monitoring

### Set Up Monitoring
- [ ] Enable Render alerts
- [ ] Monitor service health
- [ ] Set up error tracking
- [ ] Monitor database performance

### Performance Optimization
- [ ] Enable caching where appropriate
- [ ] Optimize database queries
- [ ] Monitor memory usage
- [ ] Check response times

## 🎉 Success Criteria

Your deployment is successful when:
- [ ] Both frontend and backend services are running
- [ ] All core features work as expected
- [ ] Users can access the application
- [ ] Data is being stored and retrieved correctly
- [ ] Authentication and authorization work properly
- [ ] File uploads and downloads work
- [ ] Email functionality is operational

## 📞 Support Resources

- [Render Documentation](https://render.com/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Project README](./README.md)
- [Deployment Guide](./RENDER_DEPLOYMENT.md)

---

**Note**: Keep this checklist updated as you progress through the deployment process. Each item should be checked off as it's completed.
