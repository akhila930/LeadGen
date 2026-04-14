# Supabase Migration Instructions

## Step 1: Create Supabase Project

1. Go to https://supabase.com
2. Sign up/Login with your account
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - Name: "CRM Application"
   - Database Password: (choose a strong password - save it!)
   - Region: Choose closest to your location
6. Click "Create new project"
7. Wait for setup to complete (2-3 minutes)

## Step 2: Get Project Credentials

Once your project is ready:

1. Go to Settings → API
2. Copy these values (you'll need them later):
   - Project URL
   - Project API Key (anon/public)
   - Project API Key (service_role/secret)

## Step 3: Database Setup

1. Go to SQL Editor in your Supabase dashboard
2. Run the schema files in this order:
   - 02-database-schema.sql
   - 03-row-level-security.sql
   - 04-database-functions.sql
   - 05-sample-data.sql

## Step 4: Authentication Setup

1. Go to Authentication → Settings
2. Enable Email authentication
3. Configure Google OAuth (optional):
   - Go to Authentication → Providers
   - Enable Google
   - Add your Google OAuth credentials

## Step 5: Storage Setup

1. Go to Storage
2. Create buckets:
   - "logos" (for admin logos)
   - "recordings" (for call recordings)
   - "uploads" (for file uploads)

## Next Steps

After completing these steps, proceed to the code migration phases.
