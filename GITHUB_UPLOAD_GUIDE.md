# 🚀 GitHub Upload Guide - Kustom Koats

## 🔒 **IMPORTANT: Security Check FIRST!**

Before uploading to GitHub, verify these sensitive files are **NOT** being committed:

### ❌ Files That Should NEVER Be on GitHub:
- `backend/.env` (contains SMTP passwords, API keys)
- `frontend/.env` (contains Supabase keys)
- `supabase/.env` (contains Razorpay keys)
- `node_modules/` folders
- Any file with passwords or API keys

### ✅ Files That SHOULD Be on GitHub:
- `backend/.env.example` (template without real values)
- `frontend/.env.example` (template without real values)
- `supabase/.env.example` (template without real values)

---

## 📋 **Step-by-Step Upload Process**

### **Step 1: Verify .gitignore is protecting secrets**

Your `.gitignore` already includes `.env` files, which is good! 

Run this command to verify:
```bash
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS
git status
```

**Check the output**: Make sure `.env` files are NOT listed under "Changes not staged for commit" or "Untracked files".

If you see `.env` files listed, **STOP** and add them to `.gitignore`:
```bash
# Add to .gitignore if missing
echo "*.env" >> .gitignore
echo "!*.env.example" >> .gitignore
```

---

### **Step 2: Stage all changes**

```bash
# Add all modified files
git add -A

# Or add specific files
git add .
```

**What this does**: Stages all changes for commit (modified files + new files)

---

### **Step 3: Create a commit with a descriptive message**

```bash
git commit -m "feat: Add product usage steps, fix routing, update banner system, improve email notifications"
```

**Or with more details**:
```bash
git commit -m "feat: Multiple feature updates and fixes

- Add product usage steps feature with QR code integration
- Fix navigation routing inconsistencies (Xtreem Kolorz)
- Update banner system for flexible dimensions
- Fix backend email queue service error
- Improve admin transaction navigation
- Add comprehensive email system documentation
- Update admin products page with usage steps editor
"
```

---

### **Step 4: Push to GitHub**

**Option A: Push to current branch** (database-and-backend-organization):
```bash
git push origin database-and-backend-organization
```

**Option B: Push to main branch**:
```bash
# Switch to main branch
git checkout main

# Merge your changes
git merge database-and-backend-organization

# Push to main
git push origin main
```

**Option C: Create a new branch for this update**:
```bash
# Create and switch to new branch
git checkout -b feature/product-usage-steps-and-fixes

# Push new branch to GitHub
git push -u origin feature/product-usage-steps-and-fixes
```

---

## 🔐 **Security Verification Checklist**

Before pushing, verify:

- [ ] `.env` files are NOT staged (run `git status` and check)
- [ ] `node_modules/` folders are NOT staged
- [ ] No passwords or API keys in staged files
- [ ] `.gitignore` includes:
  ```
  .env
  .env.local
  .env.development.local
  .env.test.local
  .env.production.local
  node_modules/
  ```
- [ ] Only `.env.example` files are staged (templates with placeholder values)

**To check what files are staged**:
```bash
git diff --cached --name-only
```

**To unstage a sensitive file** (if accidentally added):
```bash
git reset HEAD backend/.env
git reset HEAD frontend/.env
git reset HEAD supabase/.env
```

---

## 📝 **What Will Be Uploaded**

Based on your current changes, these files will be uploaded:

### Modified Files:
- Backend files (routes, services, controllers)
- Frontend files (pages, components)
- Supabase edge functions
- Configuration example files

### New Files (Documentation):
- `EMAIL_SYSTEM_EXPLAINED.md`
- `EMAIL_NOTIFICATIONS_GUIDE.md`
- `PRODUCT_USAGE_STEPS_IMPLEMENTATION.md`
- `FLEXIBLE_BANNER_DIMENSIONS_UPDATE.md`
- `ROUTING_FIX_SUMMARY.md`
- And other documentation files

### New Code Files:
- `backend/routes/paymentNotifications.js`
- `backend/routes/productMedia.js`
- `backend/services/hierarchicalFtpStorage.js`
- `backend/src/services/paymentEmailTrigger.js`
- Database migration files
- And others listed in `git status`

---

## 🌐 **If This Is Your First Time Pushing to GitHub**

### **1. Create a GitHub Repository**

1. Go to https://github.com/new
2. Repository name: `kustomkoats` (or your preferred name)
3. Description: "Kustom Koats E-commerce Platform"
4. Choose: **Private** (recommended for production code)
5. **DO NOT** initialize with README (you already have one)
6. Click **"Create repository"**

### **2. Connect Your Local Repo to GitHub**

```bash
# Check if remote already exists
git remote -v

# If no remote exists, add it
git remote add origin https://github.com/YOUR_USERNAME/kustomkoats.git

# If remote exists but wrong URL, update it
git remote set-url origin https://github.com/YOUR_USERNAME/kustomkoats.git
```

### **3. Push to GitHub**

```bash
# Push current branch
git push -u origin database-and-backend-organization

# Or push main branch
git checkout main
git push -u origin main
```

---

## 🔄 **Recommended Workflow**

### **For Future Updates:**

1. **Make changes** to your code
2. **Test locally** (make sure everything works)
3. **Stage changes**: `git add .`
4. **Commit**: `git commit -m "description of changes"`
5. **Push**: `git push origin BRANCH_NAME`

### **Branch Strategy:**

- **main** - Stable, production-ready code
- **develop** - Development branch for testing
- **feature/xyz** - Specific feature branches

---

## ⚠️ **Common Mistakes to Avoid**

1. **Don't commit `.env` files** with real credentials
2. **Don't commit `node_modules/`** folders (use .gitignore)
3. **Don't commit sensitive data** (passwords, API keys, tokens)
4. **Don't force push** (`git push -f`) unless you know what you're doing
5. **Don't commit large files** (videos, images >10MB) - use Git LFS or external storage

---

## 🛠️ **Quick Commands Reference**

```bash
# Check status
git status

# See what will be committed
git diff --cached

# Add all changes
git add .

# Commit with message
git commit -m "your message"

# Push to GitHub
git push origin BRANCH_NAME

# View commit history
git log --oneline

# Check remote URL
git remote -v

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Discard all uncommitted changes
git reset --hard

# View differences
git diff
```

---

## 📞 **Need Help?**

If you encounter issues:

1. **Authentication Error**: 
   - GitHub may require a Personal Access Token instead of password
   - Create token at: https://github.com/settings/tokens

2. **Remote Already Exists**:
   ```bash
   git remote set-url origin https://github.com/YOUR_USERNAME/kustomkoats.git
   ```

3. **Merge Conflicts**:
   - Resolve conflicts in files
   - Run `git add .` after fixing
   - Run `git commit -m "resolve conflicts"`

4. **Accidentally Committed Secrets**:
   - **DON'T PANIC**
   - Rotate all exposed credentials immediately
   - Remove from history (contact support if needed)

---

## ✅ **Final Checklist Before Pushing**

- [ ] All code tested locally
- [ ] No `.env` files with real credentials
- [ ] No `node_modules/` folders
- [ ] Commit message is descriptive
- [ ] `.gitignore` is properly configured
- [ ] Repository is set to **Private** (if needed)
- [ ] All new features are documented

---

**You're ready to upload! 🚀**

Run the commands in Step 2-4 and your code will be safely uploaded to GitHub!
