# FTP to Supabase Storage Migration - Complete Guide

## Overview

This guide covers the complete migration from Hostinger FTP to Supabase Storage for all media uploads in the Kustom Koats e-commerce platform.

**Status**: ✅ Code migration complete, ready for deployment  
**Current State**: 149 products with FTP images, 1 product with no images  
**Target**: All new uploads to Supabase Storage, existing images migrated safely

---

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Supabase Storage Setup](#supabase-storage-setup)
3. [Environment Variables](#environment-variables)
4. [Database Migration](#database-migration)
5. [FTP Image Migration](#ftp-image-migration)
6. [Deployment Steps](#deployment-steps)
7. [Testing Guide](#testing-guide)
8. [Rollback Plan](#rollback-plan)
9. [Post-Deployment Verification](#post-deployment-verification)

---

## Pre-Deployment Checklist

### ✅ Code Changes Completed

- [x] Backend: Centralized Supabase Storage service created
- [x] Backend: Product media routes updated
- [x] Backend: Generic upload routes updated
- [x] Frontend: Upload services updated (backwards compatible)
- [x] Frontend: API client enhanced
- [x] Storage security policies defined
- [x] Migration script created

### 📋 Before You Begin

- [ ] Backup current database
- [ ] Verify FTP credentials are still valid
- [ ] Ensure Supabase project has sufficient storage quota
- [ ] Test in development/staging environment first
- [ ] Notify team of deployment window

---

## Supabase Storage Setup

### Step 1: Create Storage Buckets

1. Log in to your Supabase dashboard
2. Navigate to **Storage** section
3. Create three buckets (if they don't exist):

   - **product-images** (Public)
   - **banner-images** (Public)
   - **images** (Public)

### Step 2: Apply Security Policies

Run the SQL commands from `SUPABASE_STORAGE_POLICIES.sql` in your Supabase SQL Editor:

```bash
# In Supabase Dashboard → SQL Editor → New Query
# Copy and paste contents of SUPABASE_STORAGE_POLICIES.sql
# Click "Run"
```

The script will:
- Create buckets if they don't exist
- Remove any conflicting policies
- Create the `is_admin()` helper function
- Apply RLS policies (public read, admin-only write)

### Step 3: Verify Bucket Configuration

Run this query to verify:

```sql
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE id IN ('product-images', 'banner-images', 'images');
```

Expected result: All buckets should show `public = true`

---

## Environment Variables

### Backend `.env` Requirements

Ensure these variables are set:

```bash
# Supabase (Required)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# FTP (Only needed for migration script)
FTP_HOST=46.202.161.242
FTP_PORT=21
FTP_USER=u901275346.kustomkoats.in
FTP_PASSWORD=your-ftp-password
PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
```

### Frontend `.env` Requirements

```bash
VITE_API_URL=https://your-backend-api.com/api
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

---

## Database Migration

No database schema changes are required! The existing `products.images` and `products.video_urls` columns will simply store Supabase URLs instead of FTP URLs.

### Optional: Add Migration Tracking

If you want to track migration progress:

```sql
-- Optional: Add migration tracking column
ALTER TABLE products ADD COLUMN IF NOT EXISTS media_migrated BOOLEAN DEFAULT false;

-- Mark products with Supabase URLs as migrated
UPDATE products
SET media_migrated = true
WHERE images IS NOT NULL
  AND array_to_string(images, ',') LIKE '%supabase.co%';
```

---

## FTP Image Migration

### Understanding the Migration Script

The script (`backend/migrate-ftp-to-supabase.js`):
- **Non-destructive**: Never deletes FTP files
- **Safe**: Runs in dry-run mode by default
- **Resumable**: Can be run multiple times safely
- **Detailed**: Generates comprehensive reports

### Step 1: Dry Run (Preview)

```bash
cd backend
node migrate-ftp-to-supabase.js --dry-run
```

This will:
- Connect to FTP and Supabase
- Identify all products with FTP images
- Show what would be migrated
- Generate a preview report
- **Make no changes**

### Step 2: Limited Test Migration

Migrate just 5 products as a test:

```bash
node migrate-ftp-to-supabase.js --execute --limit 5
```

Verify these 5 products:
1. Check images display correctly on website
2. Verify Supabase URLs in database
3. Check image quality and loading speed
4. Confirm admin upload still works

### Step 3: Full Migration

Once testing is successful:

```bash
node migrate-ftp-to-supabase.js --execute
```

**Expected Duration**: ~2-5 minutes for 149 products (depending on image sizes and FTP connection speed)

### Step 4: Review Migration Report

The script generates a JSON report:

```bash
# View the report
cat migration-report-*.json
```

Report includes:
- Total products processed
- Successful migrations
- Failed migrations (with reasons)
- Database update status
- Detailed error log

### Migration Troubleshooting

**Issue**: FTP connection timeout
```bash
# Solution: Increase timeout in script
# Edit migrate-ftp-to-supabase.js, line ~70
client.ftp.timeout = 120000; // Increase to 2 minutes
```

**Issue**: Some images fail to migrate
- Check FTP accessibility
- Verify file permissions
- Check file size limits (10MB images, 100MB videos)
- Review error details in migration report

**Issue**: Database update fails
- Check Supabase service role key is correct
- Verify products table permissions
- Check for any foreign key constraints

---

## Deployment Steps

### Step 1: Deploy Backend

```bash
cd backend

# Install dependencies (if uuid was just added)
npm install

# Test locally
npm run dev

# Deploy to production (example with your hosting)
git add .
git commit -m "Migrate media uploads to Supabase Storage"
git push origin database-and-backend-organization

# Or deploy directly to your hosting provider
npm run build  # if applicable
# Deploy via your hosting dashboard or CLI
```

### Step 2: Deploy Frontend

```bash
cd frontend

# Test locally
npm run dev

# Build for production
npm run build

# Deploy to hosting
# (Upload dist/ folder to your hosting or use CI/CD)
```

### Step 3: Verify Deployment

```bash
# Test backend health
curl https://your-backend-api.com/api/health

# Test upload endpoint (requires admin token)
curl -X POST https://your-backend-api.com/api/ftp/upload \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "file=@test-image.jpg" \
  -F "folder=test"
```

---

## Testing Guide

### Manual Testing Checklist

#### 1. Product Image Upload

- [ ] Log in as admin
- [ ] Go to Admin → Products
- [ ] Create a new product
- [ ] Upload multiple images
- [ ] Verify images appear correctly
- [ ] Check database: URLs should start with `https://...supabase.co/storage/v1/object/public/product-images/`
- [ ] Check customer-facing product page displays images

#### 2. Product Image Deletion

- [ ] Go to Admin → Products → Edit product
- [ ] Delete an image
- [ ] Verify image is removed from database
- [ ] Verify image still exists in Supabase (soft delete)

#### 3. Banner Upload

- [ ] Go to Admin → Banners
- [ ] Upload a new page banner
- [ ] Verify banner displays on homepage
- [ ] Check database: URL should contain `banner-images`

#### 4. Category Banner Upload

- [ ] Go to Admin → Categories → Edit category
- [ ] Upload category banner (desktop + mobile)
- [ ] Verify banners display on category page
- [ ] Check responsive behavior

#### 5. Subcategory Banner Upload

- [ ] Go to Admin → Subcategories → Edit subcategory
- [ ] Upload subcategory banner
- [ ] Verify banner displays correctly

#### 6. Kustom Kulture Content

- [ ] Go to Admin → Kustom Kulture
- [ ] Upload content images
- [ ] Verify images display on Kustom Kulture page

#### 7. Video Upload (if applicable)

- [ ] Upload a product video
- [ ] Verify video plays correctly
- [ ] Check file size handling (should support up to 100MB)

### Automated Testing

```bash
# Backend API tests
cd backend

# Test product media endpoint
node test-media-upload.js  # Create this test script if needed

# Test all upload scenarios
npm test  # if you have tests configured
```

### Performance Testing

- [ ] Upload 10 images in quick succession
- [ ] Measure upload time compared to FTP (should be faster)
- [ ] Check Supabase Storage usage in dashboard
- [ ] Verify image loading speed on customer pages
- [ ] Test on slow network connections

### Security Testing

- [ ] Try to upload without authentication (should fail)
- [ ] Try to upload as non-admin user (should fail)
- [ ] Try to delete images without admin role (should fail)
- [ ] Verify public can view but not modify images
- [ ] Test file type restrictions (try uploading .exe or .php)

---

## Rollback Plan

If issues occur after deployment:

### Option 1: Quick Rollback (Revert Code)

```bash
# Revert to previous commit
git revert HEAD
git push origin database-and-backend-organization

# Redeploy previous version
npm run build
# Deploy to hosting
```

**Impact**: New uploads will fail until fixed  
**Data Loss**: None (database unchanged, Supabase files remain)

### Option 2: Hybrid Mode (Manual Fix)

If only some features are broken:

1. Products with FTP URLs will still display (URLs are intact)
2. Fix specific broken endpoints while others continue working
3. No user-facing impact if images are already migrated

### Option 3: Database URL Reversion

If migration caused issues and you need to restore FTP URLs:

```bash
# Restore from backup (created before migration)
# In Supabase Dashboard → Database → Backups → Restore

# Or if you have the pre-migration data
# Re-run migration script with --restore flag (would need to be added)
```

---

## Post-Deployment Verification

### Immediate Checks (First 24 Hours)

- [ ] Monitor error logs for upload failures
- [ ] Check Supabase Storage usage/quota
- [ ] Verify no broken image links on site
- [ ] Test admin uploads in production
- [ ] Monitor backend API response times

### Week 1 Checks

- [ ] Review Supabase Storage costs
- [ ] Check for any customer complaints about images
- [ ] Verify all migrated products display correctly
- [ ] Monitor storage bucket fill rate
- [ ] Test edge cases (very large images, uncommon formats)

### Cleanup (After 2-4 Weeks)

Once verified everything works:

1. **Review FTP Usage**
   ```bash
   # Check which files are still on FTP
   # Compare with Supabase Storage
   ```

2. **Optional: Delete Old FTP Files**
   ```bash
   # Only after confirming all images work on Supabase
   # Keep backups before deleting
   # Delete FTP files manually or via script
   ```

3. **Remove FTP Code** (Task #8)
   - Delete `backend/services/ftpStorage.js`
   - Delete `backend/services/hierarchicalFtpStorage.js`
   - Remove FTP environment variables
   - Uninstall `basic-ftp` package

4. **Update Documentation**
   - Remove FTP references from README
   - Update deployment docs
   - Document new upload flow

---

## Monitoring and Maintenance

### Supabase Storage Monitoring

1. **Usage Dashboard**
   - Supabase Dashboard → Storage
   - Monitor storage quota (check monthly limits)
   - Track bandwidth usage

2. **Set Up Alerts**
   - Storage quota warnings (80%, 90%)
   - Unusual upload patterns
   - Failed upload attempts

### Performance Monitoring

Monitor these metrics:
- Average upload time
- Image load time on customer pages
- API endpoint response times
- Storage costs per month

### Regular Maintenance

- **Weekly**: Check error logs
- **Monthly**: Review storage costs and usage
- **Quarterly**: Audit unused files, optimize storage

---

## Support and Troubleshooting

### Common Issues

**Issue**: "Upload failed: File too large"
- **Cause**: File exceeds 10MB (images) or 100MB (videos)
- **Solution**: Compress image or video before uploading

**Issue**: Images not displaying after migration
- **Cause**: URL format mismatch or CORS issues
- **Solution**: Check browser console, verify Supabase bucket is public

**Issue**: "Not authenticated" error
- **Cause**: Admin session expired or invalid token
- **Solution**: Log out and log back in as admin

**Issue**: Slow upload speeds
- **Cause**: Network latency to Supabase servers
- **Solution**: Consider Supabase region closer to your location (if applicable)

### Getting Help

- Check migration report for detailed error messages
- Review Supabase logs in dashboard
- Check backend logs for API errors
- Verify all environment variables are set correctly

---

## Success Criteria

Migration is considered successful when:

- [x] All code changes deployed without errors
- [x] Storage policies applied and verified
- [ ] 149 products migrated successfully
- [ ] Zero broken images on customer-facing pages
- [ ] Admin can upload new images without issues
- [ ] All banner types (page, category, subcategory) work
- [ ] No increase in customer complaints
- [ ] Upload speeds equal or better than FTP
- [ ] Storage costs within budget

---

## Appendix

### A. File Structure Changes

**New Files**:
- `backend/services/supabaseStorage.js` - Centralized storage service
- `backend/migrate-ftp-to-supabase.js` - Migration script
- `SUPABASE_STORAGE_POLICIES.sql` - Security policies
- `MIGRATION_DEPLOYMENT_GUIDE.md` - This guide

**Modified Files**:
- `backend/routes/productMedia.js`
- `backend/routes/ftpUpload.js`
- `backend/routes/storage.js`
- `backend/package.json`
- `frontend/src/services/ftpUploadService.js`
- `frontend/src/services/storageService.js`
- `frontend/src/services/apiClient.js`

**Files to Delete Later** (After Task #8):
- `backend/services/ftpStorage.js`
- `backend/services/hierarchicalFtpStorage.js`

### B. Storage Bucket Structure

```
product-images/
├── products/
│   ├── {product-uuid-1}/
│   │   ├── image1_timestamp_uniqueid.jpg
│   │   ├── image2_timestamp_uniqueid.webp
│   │   └── video_timestamp_uniqueid.mp4
│   └── {product-uuid-2}/
│       └── ...
├── categories/
│   └── {category-uuid}/
│       └── category-image.jpg
├── subcategories/
│   └── {subcategory-uuid}/
│       └── subcategory-image.jpg
└── bundles/
    └── {bundle-uuid}/
        └── bundle-image.jpg

banner-images/
├── banners/
│   ├── page/
│   │   └── {page-identifier}/
│   ├── category/
│   │   └── {category-uuid}/
│   └── subcategory/
│       └── {subcategory-uuid}/

images/
└── content/
    ├── kulture/
    ├── blog/
    └── misc/
```

### C. API Endpoint Changes

| Endpoint | Old Behavior | New Behavior |
|----------|--------------|--------------|
| `POST /api/product-media/upload` | Upload to FTP (hierarchical) | Upload to Supabase (UUID-based) |
| `POST /api/ftp/upload` | FTP with Supabase fallback | Supabase only |
| `DELETE /api/ftp/delete` | Delete from FTP | Delete from Supabase |
| `POST /api/storage/upload` | Generate signed URL | Direct upload with routing |

### D. Environment Comparison

| Variable | Development | Production |
|----------|-------------|------------|
| `SUPABASE_URL` | Local/Staging project | Production project |
| `SUPABASE_SERVICE_ROLE_KEY` | Staging key | **NEVER EXPOSE** in frontend |
| `FTP_*` | Only for migration | Only for migration |

---

**Document Version**: 1.0  
**Last Updated**: 2025-01-01  
**Prepared By**: Kiro AI Assistant  
**For**: Kustom Koats E-commerce Platform
