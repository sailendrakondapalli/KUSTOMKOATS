-- ============================================================================
-- Supabase Storage Security Policies - ACTUAL PRODUCTION CONFIGURATION
-- ============================================================================
-- This file documents the ACTUAL storage configuration in production.
-- DO NOT REAPPLY - Policies have been manually configured and verified.
-- ============================================================================

-- ============================================================================
-- ACTUAL BUCKET CONFIGURATION (Already Applied)
-- ============================================================================
-- Buckets have been manually created and configured in production:

-- product-images bucket:
--   - Public: true (public SELECT policy applied)
--   - File size limit: 50MB (52428800 bytes)
--   - Allowed MIME types: image/jpeg, image/png, image/gif, image/webp, image/avif
--                         video/mp4, video/webm, video/quicktime, video/x-msvideo
--   - Purpose: Products, categories, subcategories, bundles, product videos

-- banner-images bucket:
--   - Public: true (public SELECT policy applied)
--   - File size limit: 10MB (10485760 bytes)
--   - Allowed MIME types: image/jpeg, image/png, image/gif, image/webp, image/avif
--   - Purpose: Page banners, category banners, subcategory banners

-- images bucket:
--   - Public: true (public SELECT policy applied)
--   - File size limit: 10MB (10485760 bytes)
--   - Allowed MIME types: image/jpeg, image/png, image/gif, image/webp, image/avif
--   - Purpose: Blog images, Kustom Kulture content, misc content

-- ============================================================================
-- ACTUAL SECURITY POLICIES (Already Applied)
-- ============================================================================
-- All three buckets have ONLY public SELECT policies.
-- All write operations (INSERT, UPDATE, DELETE) are performed exclusively via
-- backend service role key after verifying admin authentication.

-- Public read policies (ALREADY APPLIED):
-- - Public SELECT on storage.objects WHERE bucket_id = 'product-images'
-- - Public SELECT on storage.objects WHERE bucket_id = 'banner-images'
-- - Public SELECT on storage.objects WHERE bucket_id = 'images'

-- Write operations:
-- - No direct write policies on storage.objects
-- - All writes performed by backend using SUPABASE_SERVICE_ROLE_KEY
-- - Backend verifies admin authentication before allowing uploads
-- - Frontend has NO direct write access to storage buckets

-- ============================================================================
-- FILE TYPE RESTRICTIONS
-- ============================================================================
-- Supported image formats:
--   - JPEG/JPG (.jpg, .jpeg)
--   - PNG (.png)
--   - GIF (.gif)
--   - WebP (.webp)
--   - AVIF (.avif)
--   
-- Supported video formats (product-images bucket only):
--   - MP4 (.mp4)
--   - WebM (.webm)
--   - QuickTime/MOV (.mov)
--   - AVI (.avi)

-- NOT SUPPORTED:
--   - SVG files (security risk - can contain scripts)
--   - MKV files (not widely supported in browsers)

-- ============================================================================
-- VALIDATION RULES (Enforced in Backend)
-- ============================================================================
-- Backend validation (backend/services/supabaseStorage.js):
--   - Images: Max 10MB
--   - Videos: Max 50MB (matches product-images bucket limit)
--   - MIME type validation
--   - File extension validation
--   - Admin authentication required
--   - Product/category/bundle existence validation

-- Frontend validation (frontend/src/services/storageService.js):
--   - Images: Max 10MB
--   - Videos: Max 50MB
--   - Extension validation
--   - Early validation before upload attempt

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================
-- Run these queries in Supabase SQL Editor to verify current configuration:

-- 1. Check bucket configuration:
-- SELECT
--   id,
--   name,
--   public,
--   file_size_limit,
--   file_size_limit / 1024 / 1024 as limit_mb,
--   allowed_mime_types
-- FROM storage.buckets
-- WHERE id IN ('product-images', 'banner-images', 'images')
-- ORDER BY id;

-- Expected results:
--   product-images | true | 52428800 | 50 MB  | [images + videos]
--   banner-images  | true | 10485760 | 10 MB  | [images only]
--   images         | true | 10485760 | 10 MB  | [images only]

-- 2. Check storage policies:
-- SELECT
--   schemaname,
--   tablename,
--   policyname,
--   cmd,
--   qual,
--   with_check
-- FROM pg_policies
-- WHERE tablename = 'objects'
--   AND schemaname = 'storage'
-- ORDER BY policyname;

-- Expected results:
--   - Only public SELECT policies for each bucket
--   - NO INSERT/UPDATE/DELETE policies (writes via service role key)

-- 3. Test public read access:
-- Should succeed (public URLs work):
--   curl -I https://<project>.supabase.co/storage/v1/object/public/product-images/test.jpg

-- 4. Test unauthorized write:
-- Should fail with 403/401 (no direct write policies):
--   Using anon key to attempt upload should be rejected

-- ============================================================================
-- MIGRATION STATUS
-- ============================================================================
-- ✅ Buckets created and configured
-- ✅ Public read policies applied
-- ✅ Backend service role key configured
-- ✅ Admin authentication verified
-- ✅ File size limits set to actual project quota (50MB max)
-- ✅ MIME types configured (AVIF supported, SVG excluded)
-- ✅ Backend validation updated (10MB images, 50MB videos)
-- ✅ Frontend validation updated (10MB images, 50MB videos)
-- ✅ All admin uploads tested and working
-- ✅ Customer-facing pages display images correctly

-- ============================================================================
-- IMPORTANT NOTES
-- ============================================================================
-- 1. This file is for DOCUMENTATION ONLY - do not reapply these policies
-- 2. Actual policies have been manually configured in production Supabase
-- 3. Backend uses SERVICE_ROLE_KEY which bypasses RLS policies
-- 4. Frontend has NO direct storage access - all uploads via backend API
-- 5. Admin authentication is verified in backend before allowing uploads
-- 6. File size limits match actual Supabase project quota (50MB max)
-- 7. AVIF format is supported for better compression
-- 8. SVG uploads are disabled for security (can contain scripts)
-- 9. All media writes go through authenticated backend endpoints
-- 10. Migration from FTP to Supabase Storage is COMPLETE

-- ============================================================================
-- BACKEND CONFIGURATION
-- ============================================================================
-- Backend environment variables (already configured):
--   SUPABASE_URL - Your Supabase project URL
--   SUPABASE_SERVICE_ROLE_KEY - Service role key (bypasses RLS)
--   
-- Backend validation config (backend/services/supabaseStorage.js):
--   maxFileSizes:
--     image: 10 * 1024 * 1024  // 10MB
--     video: 50 * 1024 * 1024  // 50MB (matches bucket limit)
--   
--   allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif']
--   allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo']

-- ============================================================================
-- FRONTEND CONFIGURATION
-- ============================================================================
-- Frontend validation (frontend/src/services/storageService.js):
--   Image max: 10MB
--   Video max: 50MB
--   Allowed extensions: .jpg, .jpeg, .png, .gif, .webp, .avif (images)
--                       .mp4, .mov, .webm, .avi (videos)
--   
-- All uploads go through backend API:
--   POST /api/product-media/upload (for products)
--   POST /api/ftp/upload (for categories, banners, bundles, content)
--   
-- Authentication: Supabase session token passed in Authorization header

-- ============================================================================
