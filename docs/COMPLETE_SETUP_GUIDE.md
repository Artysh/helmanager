# 🎯 Complete Setup Guide - All Issues Fixed!

## ✅ What Was Fixed

1. **Security page crash** - Fixed audit log viewer
2. **Light mode navigation** - Colors now work properly
3. **Credential selection** - Can now use saved credentials
4. **Test credential button** - Added validation
5. **Worker BullMQ error** - Fixed Redis configuration

---

## 🚀 Getting Everything Running

### Step 1: Start Redis

**Option A: Docker (Recommended)**
```bash
docker run -d --name helmanager-redis -p 6379:6379 redis:7-alpine
```

**Option B: Homebrew**
```bash
brew install redis
brew services start redis
```

**Verify Redis is running:**
```bash
redis-cli ping
# Should output: PONG
```

---

### Step 2: Start Dev Server

```bash
# Terminal 1
pnpm dev
```

---

### Step 3: Start Worker

```bash
# Terminal 2 (NEW TERMINAL)
pnpm jobs:worker
```

**Expected output:**
```
[INFO] Redis connected (BullMQ)
[INFO] Worker started
```

✅ **If you see this, everything is working!**

---

## 🧪 Testing Everything

### 1. Test Security Page
```
Go to: Settings → Security
Should load without crashing ✓
Shows audit logs ✓
```

### 2. Test Light Mode
```
Click theme toggle (sun/moon icon)
Switch to light mode
Navigate between pages
Active nav items should have white text on blue gradient ✓
```

### 3. Test Saved Credentials
```
Settings → Repositories → Connect Repository
Toggle "Use existing credential"
Select a credential from dropdown
Click "Test" button
Should show: "✓ Credential is valid! Authenticated as @username"
Click "Connect Repository"
Repository connects successfully ✓
```

### 4. Test Manual Token
```
Settings → Repositories → Connect Repository
Leave "Use existing credential" unchecked
Paste your GitHub token
Click "Test Token"
Should show your username
Connect repository ✓
```

### 5. Test File Indexing
```
1. Connect a repository (using either method above)
2. Watch Terminal 2 (worker) for activity
3. Wait 1-2 minutes
4. Go to Inventory page
5. Files should appear! ✓
```

**Worker logs should show:**
```
[INFO] Processing job - jobId: 1, type: repo:scan
[INFO] Starting repository scan
[INFO] Found YAML files - count: 15
[INFO] Indexed file - path: charts/myapp/values.yaml
[INFO] Job completed successfully
```

---

## 📋 Quick Reference

### All Terminals You Need

```bash
# Terminal 1: Dev Server
pnpm dev

# Terminal 2: Worker
pnpm jobs:worker

# Terminal 3: Redis (if using Docker)
docker logs -f helmanager-redis
```

### Stop Everything

```bash
# Stop dev server: Ctrl+C in Terminal 1
# Stop worker: Ctrl+C in Terminal 2
# Stop Redis (Docker):
docker stop helmanager-redis
```

### Restart Everything

```bash
# Terminal 1
pnpm dev

# Terminal 2
pnpm jobs:worker
```

---

## 🐛 Common Issues

### "Redis connection error"

**Problem:** Redis not running  
**Solution:**
```bash
# Start Redis
docker start helmanager-redis
# or
brew services start redis
```

### "Worker not processing jobs"

**Problem:** Worker not running  
**Solution:**
```bash
# Start worker
pnpm jobs:worker
```

### "Files not appearing in Inventory"

**Checklist:**
- ✅ Redis is running
- ✅ Worker is running (Terminal 2)
- ✅ Repository connected successfully
- ✅ Wait 1-2 minutes for indexing
- ✅ Check worker logs for "Job completed"

### "Can't connect repository"

**Common causes:**
1. **404 error** - Repository doesn't exist or token lacks access
2. **401 error** - Token is invalid
3. **403 error** - Token lacks permissions or rate limited

**Solution:** Use the "Test Token" or "Test Credential" button first!

---

## 📂 Files Modified

### Core Fixes
- ✅ `components/admin/audit-log-viewer.tsx` - Fixed crash
- ✅ `components/dashboard/nav.tsx` - Fixed light mode
- ✅ `app/api/admin/repos/connect/route.ts` - Made credentials work
- ✅ `components/admin/repo-connections.tsx` - Added test button
- ✅ `app/api/admin/credentials/test/route.ts` - **NEW** endpoint

### Worker Fixes
- ✅ `lib/redis.ts` - Added `redisForBullMQ` connection
- ✅ `jobs/worker.ts` - Updated to use BullMQ Redis
- ✅ `jobs/queue.ts` - Updated to use BullMQ Redis

---

## 📚 Documentation

- `LATEST_FIXES_SUMMARY.md` - Summary of all UI/credential fixes
- `WORKER_FIX.md` - Explanation of BullMQ Redis fix
- `START_REDIS.md` - How to install and start Redis
- `REPOSITORY_INDEXING_GUIDE.md` - Complete indexing guide
- `COMPLETE_SETUP_GUIDE.md` - This file

---

## ✨ Success Checklist

- [ ] Redis is running (`redis-cli ping` returns `PONG`)
- [ ] Dev server is running (`pnpm dev`)
- [ ] Worker is running (`pnpm jobs:worker`)
- [ ] Security page loads without crashing
- [ ] Light mode navigation works
- [ ] Can test credentials with "Test" button
- [ ] Can connect repositories with saved credentials
- [ ] Can connect repositories with manual token
- [ ] Files appear in Inventory after 1-2 minutes

**When all checked, everything is working! 🎉**

---

## 🎯 Your Workflow

### Daily Development

```bash
# Start everything
docker start helmanager-redis  # or Redis is already running
pnpm dev                       # Terminal 1
pnpm jobs:worker               # Terminal 2

# Work on your project...

# Stop everything when done
# Ctrl+C in both terminals
```

### Connect a Repository

1. **Create credential first:**
   - Go to Settings → Credentials
   - Click "Add Token"
   - Paste your GitHub PAT
   - Save

2. **Connect repository:**
   - Go to Settings → Repositories
   - Click "Connect Repository"
   - Toggle "Use existing credential"
   - Select your credential
   - Click "Test" (optional but recommended)
   - Fill in owner and repo name
   - Click "Connect Repository"

3. **Wait for indexing:**
   - Watch Terminal 2 for activity
   - Wait 1-2 minutes
   - Check Inventory page
   - Your files should appear!

---

## 🎉 You're All Set!

Everything is fixed and documented. Just follow the steps above and you're good to go!

**Need help?** Check the specific documentation files for detailed troubleshooting.

Happy coding! 🚀

