# 🚀 Render Deployment Guide for BW-Lead Gen

This guide will help you deploy your BW-Lead Gen CRM application to Render, migrating from Lovable.dev.

## 📋 Project Overview

**BW-Lead Gen** is a comprehensive Customer Relationship Management (CRM) application built with:
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Node.js + Express + TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth + Google OAuth
- **File Storage**: Supabase Storage
- **Real-time**: Supabase Realtime

## 🏗️ Architecture

The application consists of two main services:
1. **Frontend** (Static Site) - React SPA
2. **Backend** (Web Service) - Node.js API server

## 📦 Pre-Deployment Setup

### 1. Supabase Database Setup

Your Supabase database is already set up. Ensure you have:
- Supabase project URL
- Supabase anon key
- Supabase service role key (for backend operations)

### 2. Environment Variables

You'll need to configure these environment variables in Render:

#### Frontend Environment Variables:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

#### Backend Environment Variables:
```env
NODE_ENV=production
PORT=10000
DB_HOST=your_supabase_db_host
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your_supabase_db_password
JWT_SECRET=your_jwt_secret_key
SESSION_SECRET=your_session_secret
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
EMAIL_USER=your_gmail_address
EMAIL_APP_PASSWORD=your_gmail_app_password
CLIENT_URL=https://your-frontend-render-url.onrender.com
FRONTEND_URL=https://your-frontend-render-url.onrender.com
```

## 🚀 Deployment Steps

### Step 1: Connect to Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click "New +" and select "Blueprint"
3. Connect your GitHub repository
4. Render will automatically detect the `render.yaml` configuration

### Step 2: Configure Environment Variables

#### For Frontend Service:
1. Go to your frontend service settings
2. Navigate to "Environment" tab
3. Add the frontend environment variables listed above

#### For Backend Service:
1. Go to your backend service settings
2. Navigate to "Environment" tab
3. Add the backend environment variables listed above

### Step 3: Deploy

1. Render will automatically build and deploy both services
2. Monitor the build logs for any issues
3. Once deployed, you'll get URLs for both services

## 🔧 Configuration Details

### Frontend Configuration
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `./dist`
- **Environment**: Static Site
- **Auto-Deploy**: Enabled (on git push)

### Backend Configuration
- **Build Command**: `cd server && npm install && npm run build`
- **Start Command**: `cd server && npm start`
- **Environment**: Node.js
- **Plan**: Starter (free tier)
- **Auto-Deploy**: Enabled (on git push)

## 🔐 Security Considerations

### Environment Variables
- Never commit sensitive environment variables to your repository
- Use Render's environment variable management
- Rotate secrets regularly

### Database Security
- Use Supabase's built-in security features
- Enable Row Level Security (RLS)
- Use service role key only for backend operations

### CORS Configuration
The backend is configured to accept requests from your frontend domain:
```typescript
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
```

## 📊 Monitoring & Logs

### Render Dashboard
- Monitor service health in Render dashboard
- View build logs and runtime logs
- Set up alerts for service failures

### Application Logging
The application includes comprehensive logging:
- Request/response logging
- Error tracking
- Database connection monitoring

## 🔄 Database Migrations

Your Supabase database schema is already set up. If you need to run migrations:

1. Use the migration files in `supabase-migration/` folder
2. Run them through Supabase dashboard or CLI
3. Test the application after migrations

## 🧪 Testing Deployment

### Health Checks
1. Frontend: Visit your frontend URL
2. Backend: Visit `https://your-backend-url.onrender.com/` (should return "API is running")

### Feature Testing
1. User authentication
2. Lead management
3. Customer management
4. File uploads
5. Email functionality
6. Real-time updates

## 🚨 Troubleshooting

### Common Issues

#### Build Failures
- Check Node.js version compatibility
- Verify all dependencies are in package.json
- Check TypeScript compilation errors

#### Runtime Errors
- Verify environment variables are set correctly
- Check database connection
- Review application logs

#### CORS Issues
- Ensure CLIENT_URL and FRONTEND_URL are set correctly
- Check that frontend URL matches backend CORS configuration

### Debug Commands
```bash
# Check build locally
npm run build

# Test backend locally
cd server && npm run build && npm start

# Check environment variables
node -e "console.log(process.env)"
```

## 📈 Scaling Considerations

### Free Tier Limitations
- Render free tier has limitations on requests and runtime
- Consider upgrading for production use

### Performance Optimization
- Enable caching where appropriate
- Optimize database queries
- Use CDN for static assets

## 🔄 Continuous Deployment

The application is configured for automatic deployment:
- Push to main branch triggers deployment
- Build and deploy both frontend and backend
- Zero-downtime deployments

## 📞 Support

If you encounter issues:
1. Check Render documentation
2. Review application logs
3. Verify environment variables
4. Test locally first

## 🎉 Success!

Once deployed, your application will be available at:
- Frontend: `https://your-frontend-service.onrender.com`
- Backend: `https://your-backend-service.onrender.com`

Your CRM application is now successfully migrated from Lovable.dev to Render!
