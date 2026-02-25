# GitHub OAuth Setup Guide

Follow these steps to enable GitHub OAuth authentication in Helmanager:

## Step 1: Create a GitHub OAuth App

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click **"New OAuth App"** (or **"Register a new application"**)
3. Fill in the application details:
   - **Application name**: `Helmanager` (or your preferred name)
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
   - **Application description**: _(optional)_ "Helm chart and Kubernetes manifest management"

4. Click **"Register application"**

## Step 2: Get Your Credentials

After creating the OAuth app, you'll see:
- **Client ID** - Copy this
- Click **"Generate a new client secret"**
- **Client Secret** - Copy this immediately (you won't see it again!)

## Step 3: Update Your `.env` File

Open `/Users/ashappo/Documents/GitHub/helmanager/.env` and update these lines:

```bash
# GitHub OAuth
GITHUB_CLIENT_ID="your_client_id_here"
GITHUB_CLIENT_SECRET="your_client_secret_here"
NEXT_PUBLIC_GITHUB_OAUTH_ENABLED="true"
```

Replace `your_client_id_here` and `your_client_secret_here` with your actual values.

## Step 4: Restart the Development Server

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
```

## Step 5: Test GitHub OAuth

1. Go to http://localhost:3000
2. Click **"Sign out"** if you're already logged in
3. On the sign-in page, you should now see **"Continue with GitHub"** button
4. Click it to test GitHub authentication!

---

## Optional: Create a GitHub Personal Access Token (for Repository Access)

To connect private repositories, you'll need a Personal Access Token:

1. Go to [GitHub Tokens](https://github.com/settings/tokens)
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Give it a name: `Helmanager Repository Access`
4. Select scopes:
   - ✅ `repo` (Full control of private repositories)
5. Click **"Generate token"**
6. **Copy the token immediately** - you won't see it again!

### Using Your Token

When connecting a repository in Settings:
1. Go to **Dashboard → Settings → Repositories tab**
2. Click **"Connect Repository"**
3. Enter:
   - **Repository Owner**: e.g., `your-username`
   - **Repository Name**: e.g., `my-helm-charts`
   - **GitHub Personal Access Token**: Paste your token here
4. Click **"Connect Repository"**

The app will automatically scan for Helm charts and YAML files!

---

## Troubleshooting

### "client_id is required" error
- Make sure you've set `GITHUB_CLIENT_ID` in `.env`
- Make sure you've set `NEXT_PUBLIC_GITHUB_OAUTH_ENABLED="true"`
- Restart the dev server

### GitHub OAuth button doesn't appear
- Check that `NEXT_PUBLIC_GITHUB_OAUTH_ENABLED` is set to `"true"` (with quotes)
- Restart the dev server
- Hard refresh your browser (Cmd+Shift+R or Ctrl+Shift+R)

### Callback URL mismatch
- Ensure your GitHub OAuth app's callback URL is exactly: `http://localhost:3000/api/auth/callback/github`
- No trailing slash

### Can't connect private repositories
- Make sure your Personal Access Token has the `repo` scope
- Check that the token hasn't expired
- Verify the owner and repository names are correct

---

## Production Setup

When deploying to production, update your GitHub OAuth app:

1. Add your production URL to the callback URLs:
   - `https://yourdomain.com/api/auth/callback/github`
2. Update `.env` in production:
   - Use environment variables in your deployment platform
   - Never commit credentials to git!

---

## What's Next?

After setting up GitHub OAuth:
1. ✅ Sign in with GitHub
2. ✅ Connect a repository via Settings → Repositories
3. ✅ Watch the inventory populate automatically
4. ✅ Edit files with the Monaco editor
5. ✅ Commit changes back to GitHub

Enjoy using Helmanager! 🎉

