# Google OAuth Setup Guide

Google OAuth is already configured in the code! You just need to set up the credentials.

## Step 1: Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable **Google+ API** (or **Google Identity Services**):
   - Go to "APIs & Services" > "Library"
   - Search for "Google+ API" or "Google Identity Services"
   - Click "Enable"

4. Create OAuth 2.0 Credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application"
   - Name it: "Roomlet"
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
     - `http://localhost:3001` (if you use a different port)
   - **Authorized redirect URIs:**
     - `http://localhost:3000/api/auth/callback/google`
     - `http://localhost:3001/api/auth/callback/google` (if needed)

5. Copy your credentials:
   - **Client ID** (looks like: `123456789-abcdefg.apps.googleusercontent.com`)
   - **Client Secret** (looks like: `GOCSPX-abcdefghijklmnop`)

## Step 2: Add to .env File

Add these lines to your `.env` file:

```env
GOOGLE_CLIENT_ID=your-client-id-here
GOOGLE_CLIENT_SECRET=your-client-secret-here
```

## Step 3: Restart Your Dev Server

```bash
# Stop the server (Ctrl+C)
# Then restart:
npm run dev
```

## Step 4: Test It

1. Go to `http://localhost:3000/auth/signin`
2. You should see "Google" and "GitHub" buttons
3. Click "Google" to test the login

## For Production

When deploying, add your production URLs:
- **Authorized JavaScript origins:**
  - `https://roomlet.com`
  - `https://www.roomlet.com`
- **Authorized redirect URIs:**
  - `https://roomlet.com/api/auth/callback/google`
  - `https://www.roomlet.com/api/auth/callback/google`

## GitHub OAuth (Optional)

If you want GitHub login too:

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in:
   - **Application name:** Roomlet
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`
4. Copy **Client ID** and **Client Secret**
5. Add to `.env`:
   ```env
   GITHUB_CLIENT_ID=your-github-client-id
   GITHUB_CLIENT_SECRET=your-github-client-secret
   ```

## Troubleshooting

**"Error: redirect_uri_mismatch"**
- Make sure the redirect URI in Google Console exactly matches: `http://localhost:3000/api/auth/callback/google`
- Check for trailing slashes or typos

**"Error: invalid_client"**
- Double-check your Client ID and Client Secret in `.env`
- Make sure there are no extra spaces or quotes

**Buttons not showing**
- Check browser console for errors
- Make sure environment variables are loaded (restart dev server)

## Current Status

✅ Google OAuth provider is configured in `lib/auth.ts`
✅ Sign-in page has Google/GitHub buttons
✅ Sign-out is implemented in the header
✅ User profile dropdown shows "Sign Out" when logged in

You just need to add the credentials to `.env`!

