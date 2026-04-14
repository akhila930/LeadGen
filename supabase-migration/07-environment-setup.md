# Environment Variables Setup

## Frontend (.env.local)

Create a `.env.local` file in your project root with these variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Google OAuth (if using)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Backend (.env)

Create a `.env` file in your server directory with these variables:

```env
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Gmail API Configuration (for email features)
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
GMAIL_REDIRECT_URI=http://localhost:5000/auth/gmail/callback

# App Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Session Configuration (can be removed with Supabase auth)
SESSION_SECRET=your_session_secret_key
```

## How to Get Supabase Credentials

1. **Project URL**: 
   - Go to your Supabase project dashboard
   - Go to Settings → API
   - Copy the "Project URL"

2. **Anon Key**:
   - In the same API settings page
   - Copy the "Project API Key" (anon/public)

3. **Service Role Key**:
   - In the same API settings page
   - Copy the "Project API Key" (service_role/secret)
   - ⚠️ Keep this secret! Only use on server-side

## Google OAuth Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API and Gmail API
4. Go to Credentials → Create Credentials → OAuth 2.0 Client IDs
5. Set authorized redirect URIs:
   - `http://localhost:3000/auth/callback` (for frontend)
   - `http://localhost:5000/auth/google/callback` (for backend)
   - Your Supabase auth callback URL

## Package Dependencies

You'll need to install these new packages:

### Frontend
```bash
npm install @supabase/supabase-js @supabase/auth-ui-react @supabase/auth-ui-shared
```

### Backend
```bash
npm install @supabase/supabase-js
```

## Migration Steps Summary

1. ✅ Create Supabase project
2. ✅ Run SQL schema files
3. ✅ Set up environment variables
4. ✅ Install Supabase packages
5. 🔄 Update authentication code
6. 🔄 Update API endpoints
7. 🔄 Update frontend components
8. 🔄 Test all functionality

## Important Notes

- The Supabase Row Level Security (RLS) policies will handle data access permissions
- Authentication will be handled by Supabase Auth instead of custom JWT
- File uploads will use Supabase Storage instead of local file system
- Real-time features can be added using Supabase Realtime
- All existing functionality will be preserved
