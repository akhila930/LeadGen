# 🚀 Production Deployment Guide

This guide covers deploying your Supabase CRM application to production.

## 📋 Pre-Deployment Checklist

### ✅ Development Complete
- [ ] All migration steps completed successfully
- [ ] All features tested locally
- [ ] Authentication working properly
- [ ] Database permissions (RLS) tested
- [ ] File uploads working
- [ ] Real-time features tested (if implemented)

### ✅ Environment Setup
- [ ] Production Supabase project created
- [ ] Production database schema deployed
- [ ] Environment variables configured
- [ ] Google OAuth configured for production
- [ ] Storage buckets created

## 🌐 Deployment Options

### Option 1: Vercel (Recommended for React/Next.js)

1. **Prepare for Vercel**
   ```bash
   # Install Vercel CLI
   npm install -g vercel
   
   # Login to Vercel
   vercel login
   ```

2. **Configure Environment Variables**
   ```bash
   # In your Vercel dashboard or via CLI
   vercel env add NEXT_PUBLIC_SUPABASE_URL
   vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
   vercel env add NEXT_PUBLIC_GOOGLE_CLIENT_ID
   ```

3. **Deploy**
   ```bash
   # Deploy to Vercel
   vercel --prod
   ```

### Option 2: Netlify

1. **Build Configuration**
   ```toml
   # netlify.toml
   [build]
     command = "npm run build"
     publish = "dist"
   
   [build.environment]
     NODE_VERSION = "18"
   
   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

2. **Environment Variables**
   - Go to Site Settings → Environment Variables
   - Add your Supabase credentials

### Option 3: AWS Amplify

1. **Connect Repository**
   - Connect your GitHub/GitLab repository
   - Configure build settings

2. **Build Configuration**
   ```yaml
   # amplify.yml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm install
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: dist
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```

### Option 4: Docker Deployment

1. **Create Dockerfile**
   ```dockerfile
   # Frontend Dockerfile
   FROM node:18-alpine AS builder
   
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --only=production
   
   COPY . .
   RUN npm run build
   
   FROM nginx:alpine
   COPY --from=builder /app/dist /usr/share/nginx/html
   COPY nginx.conf /etc/nginx/nginx.conf
   
   EXPOSE 80
   CMD ["nginx", "-g", "daemon off;"]
   ```

2. **Nginx Configuration**
   ```nginx
   # nginx.conf
   events {
     worker_connections 1024;
   }
   
   http {
     include /etc/nginx/mime.types;
     default_type application/octet-stream;
   
     server {
       listen 80;
       server_name localhost;
       root /usr/share/nginx/html;
       index index.html;
   
       location / {
         try_files $uri $uri/ /index.html;
       }
   
       location /api {
         proxy_pass http://backend:5000;
         proxy_set_header Host $host;
         proxy_set_header X-Real-IP $remote_addr;
       }
     }
   }
   ```

3. **Docker Compose**
   ```yaml
   # docker-compose.yml
   version: '3.8'
   
   services:
     frontend:
       build: .
       ports:
         - "80:80"
       environment:
         - NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
         - NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
       depends_on:
         - backend
   
     backend:
       build: ./server
       ports:
         - "5000:5000"
       environment:
         - SUPABASE_URL=${SUPABASE_URL}
         - SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
         - SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}
   ```

## 🔧 Backend Deployment

### Option 1: Railway

1. **Connect Repository**
   ```bash
   # Install Railway CLI
   npm install -g @railway/cli
   
   # Login and deploy
   railway login
   railway link
   railway up
   ```

2. **Environment Variables**
   ```bash
   railway variables set SUPABASE_URL=your_url
   railway variables set SUPABASE_ANON_KEY=your_key
   railway variables set SUPABASE_SERVICE_ROLE_KEY=your_service_key
   ```

### Option 2: Heroku

1. **Prepare for Heroku**
   ```json
   // package.json - add engines
   {
     "engines": {
       "node": "18.x"
     },
     "scripts": {
       "start": "node dist/server.js",
       "build": "tsc"
     }
   }
   ```

2. **Deploy**
   ```bash
   # Install Heroku CLI and login
   heroku create your-crm-api
   heroku config:set SUPABASE_URL=your_url
   heroku config:set SUPABASE_ANON_KEY=your_key
   heroku config:set SUPABASE_SERVICE_ROLE_KEY=your_service_key
   
   git push heroku main
   ```

### Option 3: DigitalOcean App Platform

1. **App Spec**
   ```yaml
   # .do/app.yaml
   name: crm-backend
   services:
   - name: api
     source_dir: /server
     github:
       repo: your-username/your-repo
       branch: main
     run_command: npm start
     environment_slug: node-js
     instance_count: 1
     instance_size_slug: basic-xxs
     envs:
     - key: SUPABASE_URL
       value: your_supabase_url
     - key: SUPABASE_ANON_KEY
       value: your_anon_key
     - key: SUPABASE_SERVICE_ROLE_KEY
       value: your_service_key
       type: SECRET
   ```

## 🔒 Production Security

### 1. Environment Variables
```bash
# Production environment variables
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key  # Keep secret!

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# App URLs
NEXT_PUBLIC_APP_URL=https://your-domain.com
FRONTEND_URL=https://your-domain.com
```

### 2. Supabase Security Settings

1. **Auth Settings**
   - Set site URL to your production domain
   - Configure redirect URLs
   - Enable email confirmations
   - Set up custom SMTP (optional)

2. **Database Security**
   - Review RLS policies
   - Check user permissions
   - Enable audit logging
   - Set up database backups

3. **API Security**
   - Enable API rate limiting
   - Configure CORS properly
   - Use service role key only on backend

### 3. Domain Configuration

1. **Custom Domain**
   ```bash
   # Add custom domain in Supabase dashboard
   # Update DNS records
   # Configure SSL certificate
   ```

2. **CORS Configuration**
   ```sql
   -- Update allowed origins in Supabase
   -- Go to Settings → API → CORS
   -- Add your production domain
   ```

## 📊 Monitoring & Analytics

### 1. Supabase Monitoring
- Enable database metrics
- Set up log retention
- Configure alerts
- Monitor API usage

### 2. Application Monitoring
```typescript
// Add error tracking (e.g., Sentry)
import * as Sentry from "@sentry/react"

Sentry.init({
  dsn: "your_sentry_dsn",
  environment: process.env.NODE_ENV
})
```

### 3. Performance Monitoring
```typescript
// Add performance monitoring
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals'

getCLS(console.log)
getFID(console.log)
getFCP(console.log)
getLCP(console.log)
getTTFB(console.log)
```

## 🔄 CI/CD Pipeline

### GitHub Actions Example
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Build application
      run: npm run build
      env:
        NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
        NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
    
    - name: Deploy to Vercel
      uses: amondnet/vercel-action@v20
      with:
        vercel-token: ${{ secrets.VERCEL_TOKEN }}
        vercel-org-id: ${{ secrets.ORG_ID }}
        vercel-project-id: ${{ secrets.PROJECT_ID }}
        vercel-args: '--prod'
```

## 🚀 Go Live Checklist

### Final Steps
- [ ] Production database deployed and tested
- [ ] Frontend deployed and accessible
- [ ] Backend deployed and responding
- [ ] Authentication working in production
- [ ] File uploads working
- [ ] Email notifications working
- [ ] All environment variables set
- [ ] SSL certificates configured
- [ ] Custom domain configured (if applicable)
- [ ] Monitoring and alerts set up
- [ ] Backup strategy implemented
- [ ] Team access configured

### Post-Launch
- [ ] Monitor application performance
- [ ] Check error logs
- [ ] Verify all features working
- [ ] Test user registration/login
- [ ] Verify data synchronization
- [ ] Check real-time features
- [ ] Monitor database performance
- [ ] Set up regular backups

## 📞 Support & Maintenance

### Regular Maintenance
- Monitor Supabase usage and billing
- Review and update dependencies
- Check security updates
- Monitor application performance
- Review user feedback
- Update documentation

### Scaling Considerations
- Monitor database performance
- Consider read replicas for heavy read workloads
- Implement caching strategies
- Optimize database queries
- Consider CDN for static assets
- Monitor and optimize bundle sizes

**Your CRM application is now ready for production! 🎉**
