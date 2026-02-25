# Troubleshooting Guide

## Common Issues and Fixes

### ✅ Fixed: Google Fonts Loading Errors

**Problem:**
```
FetchError: request to https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap failed
```

**Solution:**
Added fallback fonts and `display: swap` to the Inter font configuration in `app/layout.tsx`:
```typescript
const inter = Inter({ 
  subsets: ['latin'],
  display: 'swap',
  fallback: ['system-ui', 'arial'],
});
```

**Result:** The app now gracefully falls back to system fonts if Google Fonts fails to load.

---

### ✅ Fixed: GitHub OAuth Errors

**Problem:**
```
[next-auth][error][SIGNIN_OAUTH_ERROR] client_id is required
```

**Solution:**
1. Modified `lib/auth/config.ts` to conditionally include GitHub provider only when credentials are set:
```typescript
// Build providers array conditionally
const providers = [];

// Only add GitHub provider if credentials are configured
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  providers.push(GithubProvider({...}));
}

// Always include credentials provider
providers.push(CredentialsProvider({...}));
```

2. Updated `app/auth/signin/page.tsx` to conditionally render GitHub button:
```typescript
const isGitHubEnabled = process.env.NEXT_PUBLIC_GITHUB_OAUTH_ENABLED === 'true';

{isGitHubEnabled && (
  <Button onClick={handleGitHubSignIn}>
    Continue with GitHub
  </Button>
)}
```

3. Added environment variable to `.env`:
```
NEXT_PUBLIC_GITHUB_OAUTH_ENABLED="false"
```

**Result:** No more OAuth errors. GitHub sign-in is cleanly disabled until credentials are configured.

---

## How to Enable GitHub OAuth (Optional)

When you're ready to enable GitHub authentication:

1. **Create a GitHub OAuth App:**
   - Go to https://github.com/settings/developers
   - Click "New OAuth App"
   - Set **Homepage URL**: `http://localhost:3000`
   - Set **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`

2. **Update your `.env` file:**
   ```bash
   GITHUB_CLIENT_ID="your-client-id-here"
   GITHUB_CLIENT_SECRET="your-client-secret-here"
   NEXT_PUBLIC_GITHUB_OAUTH_ENABLED="true"
   ```

3. **Restart the dev server:**
   ```bash
   npm run dev
   ```

---

## Current Status

✅ **All errors resolved!**
- Font loading: Working with fallbacks
- GitHub OAuth: Cleanly disabled (no errors)
- Sign-in page: Fully functional with credentials
- Dashboard: Accessible after login

### Test the Application

1. **Open your browser:** http://localhost:3000
2. **Sign in with demo credentials:**
   - Email: `admin@sentralops.com`
   - Password: `password123`
3. **Explore the dashboard and inventory views**

---

## Next Steps

The core application is now working smoothly! Remaining features to implement:
- [ ] Monaco editor integration for YAML editing
- [ ] Git commit/PR workflows
- [ ] Organization admin panel
- [ ] Stripe billing integration
- [ ] Enhanced security features (rate limiting, audit logs)
- [ ] Full API routes for all endpoints
- [ ] Observability setup (OpenTelemetry, Prometheus)

See `TODO` items in the project for detailed tracking.

