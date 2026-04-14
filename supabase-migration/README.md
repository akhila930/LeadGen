# 🚀 Complete Supabase Migration Guide

This guide will help you migrate your BW-Lead_Gen application from local PostgreSQL to Supabase while maintaining all existing functionality.

## 📋 Migration Overview

**What we're doing:**
- ✅ Moving from local PostgreSQL to Supabase (cloud PostgreSQL)
- ✅ Replacing custom JWT auth with Supabase Auth
- ✅ Implementing Row Level Security (RLS) for data protection
- ✅ Adding real-time capabilities
- ✅ Using Supabase Storage for file uploads
- ✅ Maintaining all existing features and UI

**What stays the same:**
- ✅ All your React components and UI
- ✅ All business logic and workflows
- ✅ User roles and permissions
- ✅ Lead/Customer management features
- ✅ Communication tracking
- ✅ Follow-up system
- ✅ Dashboard and analytics

## 🎯 Step-by-Step Migration

### Phase 1: Supabase Setup (15 minutes)

1. **Create Supabase Project**
   ```bash
   # Go to https://supabase.com
   # Click "New Project"
   # Choose organization and enter project details
   # Wait for setup to complete
   ```

2. **Get Your Credentials**
   ```bash
   # Go to Settings → API in your Supabase dashboard
   # Copy these values:
   # - Project URL
   # - Project API Key (anon/public)
   # - Project API Key (service_role/secret)
   ```

3. **Run Database Setup**
   ```sql
   -- In Supabase SQL Editor, run these files in order:
   -- 1. supabase-migration/02-database-schema.sql
   -- 2. supabase-migration/03-row-level-security.sql
   -- 3. supabase-migration/04-database-functions.sql
   -- 4. supabase-migration/05-sample-data.sql (optional)
   ```

### Phase 2: Code Migration (30 minutes)

1. **Run Migration Script**
   ```bash
   # Make the script executable
   chmod +x supabase-migration/10-migration-script.js
   
   # Run the migration script
   node supabase-migration/10-migration-script.js
   ```

2. **Update Environment Variables**
   ```bash
   # Update .env.local with your Supabase credentials
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   
   # Update server/.env with your Supabase credentials
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

3. **Update Your Code**
   ```typescript
   // Replace imports in your components:
   
   // OLD:
   import { useAuth } from '../contexts/AuthContext'
   import { api } from '../services/api'
   
   // NEW:
   import { useAuth } from '../contexts/AuthContext' // Updated version
   import { apiService } from '../lib/supabase/api'
   ```

### Phase 3: Component Updates (45 minutes)

1. **Update Authentication Components**
   ```typescript
   // Replace your login component logic:
   
   // OLD:
   const handleLogin = async (email, password) => {
     const response = await api.post('/auth/login', { email, password })
     // Handle response...
   }
   
   // NEW:
   const { signIn } = useAuth()
   const handleLogin = async (email, password) => {
     await signIn(email, password)
     // User is automatically updated in context
   }
   ```

2. **Update API Calls**
   ```typescript
   // Replace your API calls:
   
   // OLD:
   const leads = await api.get('/leads')
   
   // NEW:
   const leads = await apiService.getLeads()
   ```

3. **Update Context Provider**
   ```typescript
   // Replace your App.tsx or main component:
   
   // OLD:
   import { AuthProvider } from './contexts/AuthContext'
   
   // NEW:
   import { AuthProvider } from './contexts/AuthContext' // Updated version
   ```

### Phase 4: Storage Migration (20 minutes)

1. **Create Storage Buckets**
   ```bash
   # In Supabase Dashboard → Storage:
   # Create buckets: "logos", "recordings", "uploads"
   ```

2. **Update File Upload Logic**
   ```typescript
   // Replace file upload code:
   
   // OLD:
   const formData = new FormData()
   formData.append('file', file)
   const response = await api.post('/upload', formData)
   
   // NEW:
   const { data, error } = await supabase.storage
     .from('uploads')
     .upload(`${Date.now()}_${file.name}`, file)
   ```

### Phase 5: Testing (30 minutes)

1. **Test Authentication**
   - [ ] Email/password login
   - [ ] Google OAuth (if configured)
   - [ ] User registration
   - [ ] Logout functionality

2. **Test CRUD Operations**
   - [ ] Create/Read/Update/Delete leads
   - [ ] Create/Read/Update/Delete customers
   - [ ] Communication logging
   - [ ] Follow-up management

3. **Test Permissions**
   - [ ] Developer can access everything
   - [ ] Admin can access subordinate data
   - [ ] Employee can only access assigned data

4. **Test Dashboard**
   - [ ] Statistics display correctly
   - [ ] Charts render properly
   - [ ] Real-time updates work

## 🔧 Troubleshooting

### Common Issues and Solutions

1. **"User not found" errors**
   ```sql
   -- Make sure you've run the sample data SQL
   -- Or create your first user manually in Supabase Auth
   ```

2. **Permission denied errors**
   ```sql
   -- Check RLS policies are correctly applied
   -- Verify user roles in the users table
   ```

3. **Environment variable issues**
   ```bash
   # Make sure all environment variables are set
   # Restart your development server after updating .env files
   ```

4. **Database connection issues**
   ```bash
   # Verify your Supabase project is active
   # Check your internet connection
   # Verify API keys are correct
   ```

## 🎉 Benefits After Migration

### Immediate Benefits
- ✅ **No Database Setup**: No need to manage PostgreSQL locally
- ✅ **Built-in Authentication**: Robust auth system with OAuth support
- ✅ **Automatic Backups**: Your data is automatically backed up
- ✅ **Real-time Features**: Easy to add live updates
- ✅ **Scalability**: Automatically scales with your usage

### Advanced Features You Can Add
- 🔄 **Real-time Updates**: See changes instantly across all users
- 📱 **Mobile App**: Use the same backend for mobile apps
- 🌍 **Global CDN**: Fast access from anywhere in the world
- 📊 **Analytics**: Built-in analytics and monitoring
- 🔒 **Advanced Security**: Row-level security and audit logs

## 📞 Support

If you encounter any issues during migration:

1. **Check the migration files** in the `supabase-migration/` directory
2. **Review Supabase documentation** at https://supabase.com/docs
3. **Test each component individually** to isolate issues
4. **Check browser console** for error messages
5. **Verify environment variables** are correctly set

## 🚀 Next Steps

After successful migration:

1. **Deploy to Production**: Use Supabase's production environment
2. **Set up Monitoring**: Configure alerts and monitoring
3. **Add Real-time Features**: Implement live updates
4. **Optimize Performance**: Add indexes and optimize queries
5. **Scale as Needed**: Upgrade your Supabase plan when you grow

**Estimated Total Migration Time: 2-3 hours**

Good luck with your migration! 🎉
