# Post-Migration Cleanup Guide

## Overview

After successfully migrating all images from FTP to Supabase Storage and verifying everything works correctly (recommended: 2-4 weeks of production use), you can safely remove FTP-related code and dependencies.

**⚠️ WARNING**: Only proceed with this cleanup AFTER:
1. All 149 products have been migrated to Supabase Storage
2. Production has been running successfully for at least 2 weeks
3. All images display correctly on the website
4. You have confirmed backups of FTP files (if needed)

---

## Step 1: Remove FTP Service Files

These files are no longer needed after migration:

```bash
cd backend

# Remove FTP service files
rm services/ftpStorage.js
rm services/hierarchicalFtpStorage.js

# Remove migration script (keep if you want to preserve for reference)
# rm migrate-ftp-to-supabase.js
```

**Files to remove**:
- `backend/services/ftpStorage.js` - Legacy FTP upload service
- `backend/services/hierarchicalFtpStorage.js` - Hierarchical FTP service
- `backend/migrate-ftp-to-supabase.js` - (Optional: keep for reference)

---

## Step 2: Remove FTP Dependencies

Update `backend/package.json` to remove FTP package:

```bash
cd backend
npm uninstall basic-ftp
```

This will:
- Remove `basic-ftp` from dependencies
- Remove package from `node_modules`
- Update `package-lock.json`

---

## Step 3: Remove FTP Environment Variables

Edit `backend/.env` and remove:

```bash
# Remove these lines (only if FTP is no longer needed for any purpose)
FTP_HOST=46.202.161.242
FTP_PORT=21
FTP_USER=u901275346.kustomkoats.in
FTP_PASSWORD=your-ftp-password
PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
```

Also update `backend/.env.example` to remove FTP variable examples.

---

## Step 4: Clean Up Code References

### Backend Routes

The following files have been updated to use Supabase but may have comments or old code:

1. **backend/routes/productMedia.js** - Already cleaned ✅
2. **backend/routes/ftpUpload.js** - Already cleaned ✅
3. **backend/routes/storage.js** - Already cleaned ✅

### Frontend Services

1. **frontend/src/services/ftpUploadService.js** - Keep as is (provides backwards compatibility)
2. **frontend/src/services/storageService.js** - Already updated ✅

---

## Step 5: Optional: Rename Legacy Function Names

If you want to fully remove FTP naming from the codebase:

### Option A: Update all admin pages

Replace all instances of `uploadToHostinger` with `uploadToSupabaseStorage`:

```bash
cd frontend/src/pages/admin

# Find all files using uploadToHostinger
grep -r "uploadToHostinger" .

# Update each file:
# - AdminProductsPage.jsx
# - AdminBannersPage.jsx (uses direct API call)
# - AdminCategoryBannersPage.jsx
# - AdminSubcategoryBannersPage.jsx
# - AdminKustomKulturePage.jsx
```

### Option B: Keep legacy names (Recommended)

Keep the legacy function names in `ftpUploadService.js` for backward compatibility. This is the safer option and requires no changes to admin pages.

---

## Step 6: Update Documentation

Update project documentation to reflect Supabase Storage:

### Files to update:

1. **README.md** - Remove FTP setup instructions
2. **API documentation** - Update upload endpoint descriptions
3. **Admin documentation** - Update admin guide with Supabase upload info

### Example README.md updates:

```markdown
## Media Storage

All media files (product images, banners, videos) are stored in Supabase Storage:

- **product-images**: Product photos, category/subcategory images, bundles
- **banner-images**: All banner types (page, category, subcategory)
- **images**: Blog posts, Kustom Kulture content, misc content

### Storage Structure
- UUID-based paths for products: `products/{productUuid}/{filename}`
- Stable URLs that never break even if product names change
- Public read access, admin-only write access via backend API
```

---

## Step 7: Delete Old FTP Files (Optional)

**⚠️ CRITICAL WARNING**: Only do this after confirming all images work on Supabase!

### Before deleting FTP files:

1. ✅ Verify all 149 products display images correctly
2. ✅ Verify all banners display correctly
3. ✅ Check all category/subcategory images work
4. ✅ Test all admin upload functionality
5. ✅ Confirm with team that everything works
6. ✅ Create a final backup of FTP files

### How to backup FTP files:

```bash
# Option 1: Download via FTP client (FileZilla, WinSCP)
# Connect to FTP and download /public_html/uploads/ folder

# Option 2: Use FTP command line
cd backups
mkdir ftp-backup-$(date +%Y%m%d)
cd ftp-backup-$(date +%Y%m%d)

# Download all files
# (Use your FTP client to recursively download /public_html/uploads/)
```

### Delete FTP files:

Once backed up and verified:

```bash
# Via FTP client: Delete /public_html/uploads/kustom_koats/ folder
# Or via hosting control panel file manager
```

---

## Step 8: Update Deployment Configuration

If you have deployment scripts or CI/CD pipelines:

### Remove FTP-related steps:

```yaml
# Example: Remove from .github/workflows/deploy.yml
# Remove any FTP credential setup
# Remove any FTP file sync steps
```

### Update environment variable documentation:

```bash
# Update deployment documentation to remove FTP variables
# Update hosting provider environment variable configuration
```

---

## Step 9: Verify Cleanup

Run these checks to ensure clean removal:

### Check for lingering FTP references:

```bash
cd backend

# Search for FTP imports
grep -r "ftpStorage" .
grep -r "hierarchicalFtpStorage" .
grep -r "basic-ftp" .

# Should only find references in:
# - migrate-ftp-to-supabase.js (if kept)
# - node_modules (until npm uninstall)
```

### Check package.json:

```bash
# Verify basic-ftp is not in dependencies
cat backend/package.json | grep "basic-ftp"
# Should return nothing
```

### Check environment files:

```bash
# Verify FTP variables are removed
cat backend/.env | grep FTP
# Should return nothing (or only comments)
```

---

## Step 10: Final Testing

After cleanup, test the entire upload flow:

### Test checklist:

- [ ] Backend starts without errors
- [ ] Frontend builds without errors
- [ ] Admin can upload product images
- [ ] Admin can upload banners
- [ ] Admin can upload category/subcategory images
- [ ] Admin can upload Kustom Kulture content
- [ ] All existing images display correctly
- [ ] No console errors related to FTP
- [ ] No broken image links on customer pages

---

## Rollback (If Issues Occur)

If you encounter issues after cleanup:

### Restore FTP services:

```bash
git checkout HEAD~1 -- backend/services/ftpStorage.js
git checkout HEAD~1 -- backend/services/hierarchicalFtpStorage.js
npm install basic-ftp
```

### Restore environment variables:

```bash
# Re-add FTP variables to .env
FTP_HOST=46.202.161.242
FTP_PORT=21
FTP_USER=u901275346.kustomkoats.in
FTP_PASSWORD=your-ftp-password
PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
```

### Redeploy:

```bash
npm run build
# Deploy to production
```

---

## Cleanup Checklist

Use this checklist to track cleanup progress:

### Pre-Cleanup Verification
- [ ] All 149 products migrated successfully
- [ ] Production running smoothly for 2+ weeks
- [ ] No image-related customer complaints
- [ ] Team approval to proceed with cleanup
- [ ] FTP files backed up (if needed)

### Code Cleanup
- [ ] Removed `backend/services/ftpStorage.js`
- [ ] Removed `backend/services/hierarchicalFtpStorage.js`
- [ ] Uninstalled `basic-ftp` package
- [ ] Removed FTP environment variables from `.env`
- [ ] Updated `.env.example`

### Optional Cleanup
- [ ] Renamed legacy function names (if desired)
- [ ] Updated README.md
- [ ] Updated API documentation
- [ ] Deleted old FTP files (after backup)
- [ ] Updated deployment scripts

### Verification
- [ ] No FTP code references (except legacy names)
- [ ] Backend starts successfully
- [ ] Frontend builds successfully
- [ ] All upload functionality works
- [ ] All images display correctly
- [ ] No console errors

### Final Steps
- [ ] Deployed to production
- [ ] Monitored for 24-48 hours
- [ ] Confirmed no issues
- [ ] Updated project documentation
- [ ] Archived FTP backups securely

---

## Timeline Recommendation

| Week | Activity |
|------|----------|
| Week 0 | Complete migration, deploy to production |
| Week 1-2 | Monitor production, verify all images work |
| Week 3 | Get team approval for cleanup |
| Week 4 | Perform cleanup, backup FTP files |
| Week 5 | Delete FTP files (optional) |
| Week 6+ | Archive FTP backups, update documentation |

---

## Questions & Answers

**Q: Can I delete the migration script?**  
A: Keep it for at least 6 months as reference. You may need it if you discover any missed images or need to verify migration history.

**Q: Should I delete FTP files immediately?**  
A: No. Keep them for at least 1-2 months as a safety backup. Storage costs are minimal compared to the risk of data loss.

**Q: What if I find an old product with FTP images later?**  
A: The migration script can be re-run safely. It will only migrate images that haven't been migrated yet.

**Q: Can I remove the FTP environment variables?**  
A: Yes, but only after you're certain you won't need to run the migration script again. Consider keeping them (commented out) for reference.

**Q: What about the `/api/ftp/upload` endpoint?**  
A: Keep it! It's been repurposed to handle Supabase uploads. Only the name references FTP; the functionality is pure Supabase.

---

## Support

If you encounter issues during cleanup:

1. Check backend error logs
2. Review recent git commits
3. Test in staging environment first
4. Revert to previous working state if needed
5. Contact development team for assistance

---

**Document Version**: 1.0  
**Cleanup Status**: ⏳ Pending (to be performed after 2-4 weeks of production use)  
**Next Review**: After migration deployment + 2 weeks
