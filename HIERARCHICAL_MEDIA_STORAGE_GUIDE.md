# Hierarchical Media Storage System - Implementation Guide

## Overview

The KUSTOM KOATS e-commerce platform now uses a hierarchical FTP storage structure for product media files, organized by category, subcategory, and SKU.

### Storage Structure

```
kustom_koats/
  └── {category_uuid}/
      └── {subcategory_uuid}/
          └── {sku_id}/
              └── media/
                  ├── images/
                  │   ├── product_123456_abc.jpg
                  │   ├── product_123456_def.jpg
                  │   └── ...
                  └── video/
                      ├── demo_123456_xyz.mp4
                      └── ...
```

## Benefits

✅ **Organized Structure**: Media files are automatically organized by product hierarchy  
✅ **Easy Management**: Find all media for a product by navigating to its SKU folder  
✅ **No Name Conflicts**: Each product has its own isolated directory  
✅ **Scalable**: Structure supports unlimited products and categories  
✅ **Migration Safe**: Automatic migration from old flat structure  
✅ **Change Resilient**: Handles category/subcategory/SKU changes gracefully

## Implementation Files

### Backend Services
- `backend/services/hierarchicalFtpStorage.js` - Core FTP operations
- `backend/routes/productMedia.js` - API endpoints for media management

### Database
- `database/migrations/migration042.sql` - Adds `video_urls` column to products

### Scripts
- `backend/scripts/migrateAllProductMedia.js` - Batch migration utility

## API Endpoints

### 1. Upload Single File

**POST** `/api/product-media/upload`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Body (multipart/form-data):**
- `file`: File to upload (image or video)
- `productId`: Product UUID
- `mediaType`: `"images"` or `"video"`

**Response:**
```json
{
  "success": true,
  "url": "https://www.kustomkoats.in/uploads/kustom_koats/{cat_uuid}/{sub_uuid}/{sku}/media/images/file.jpg",
  "path": "kustom_koats/{cat_uuid}/{sub_uuid}/{sku}/media/images/file.jpg",
  "filename": "file_1234567890_abc.jpg",
  "productId": "uuid",
  "mediaType": "images"
}
```

### 2. Upload Multiple Files

**POST** `/api/product-media/upload-multiple`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Body (multipart/form-data):**
- `files[]`: Array of files (max 10)
- `productId`: Product UUID
- `mediaType`: `"images"` or `"video"`

**Response:**
```json
{
  "success": true,
  "uploaded": 5,
  "failed": 0,
  "results": [
    {
      "url": "...",
      "path": "...",
      "filename": "..."
    }
  ],
  "errors": []
}
```

### 3. Delete File

**DELETE** `/api/product-media/delete`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Body:**
```json
{
  "url": "https://www.kustomkoats.in/uploads/kustom_koats/.../file.jpg",
  "productId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "File deleted",
  "url": "..."
}
```

### 4. List Product Media

**GET** `/api/product-media/list/{productId}?type=images`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Query Params:**
- `type` (optional): `"images"` or `"video"` - filter by type

**Response:**
```json
{
  "success": true,
  "productId": "uuid",
  "count": 3,
  "files": [
    {
      "filename": "product_123_abc.jpg",
      "url": "https://...",
      "path": "kustom_koats/.../media/images/product_123_abc.jpg",
      "size": 245678,
      "modified": "2024-12-01T...",
      "type": "images"
    }
  ]
}
```

### 5. Migrate Product

**POST** `/api/product-media/migrate/{productId}`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Response:**
```json
{
  "success": true,
  "migrated": [
    {
      "oldUrl": "https://.../products/old.jpg",
      "newUrl": "https://.../kustom_koats/.../media/images/old.jpg",
      "filename": "old_123_abc.jpg"
    }
  ],
  "failed": [],
  "message": "Migrated 3 files, 0 failed"
}
```

### 6. Handle Metadata Change

**POST** `/api/product-media/handle-metadata-change`

**Headers:**
- `Authorization: Bearer {admin_token}`

**Body:**
```json
{
  "productId": "uuid",
  "oldDetails": {
    "categoryId": "old-cat-uuid",
    "subcategoryId": "old-sub-uuid",
    "sku": "OLD-SKU"
  },
  "newDetails": {
    "categoryId": "new-cat-uuid",
    "subcategoryId": "new-sub-uuid",
    "sku": "NEW-SKU"
  }
}
```

**Response:**
```json
{
  "success": true,
  "moved": 5,
  "failed": 0,
  "message": "Moved 5 files, 0 failed"
}
```

## Database Schema

### Products Table Updates

```sql
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS video_urls TEXT[] DEFAULT '{}';

-- Existing columns used:
-- id UUID
-- sku TEXT
-- subcategory_id UUID (FK to subcategories)
-- images TEXT[]
-- video_urls TEXT[] (new)
```

### Required Relationships

Products must have:
- Valid SKU
- Valid subcategory_id (which links to categories)

Subcategories table:
```sql
CREATE TABLE subcategories (
  id UUID PRIMARY KEY,
  category_id UUID REFERENCES categories(id),
  name TEXT,
  slug TEXT,
  ...
);
```

Categories table:
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY,
  name TEXT,
  slug TEXT,
  ...
);
```

## Migration Process

### Automatic Batch Migration

Run the migration script to migrate all products at once:

```bash
cd backend
node scripts/migrateAllProductMedia.js
```

**What it does:**
1. Fetches all products with images and valid metadata
2. Uploads each image to new hierarchical structure
3. Verifies successful upload
4. Updates database with new URLs
5. Deletes old files after verification
6. Provides detailed progress and error reporting

**Safety Features:**
- 5-second countdown before starting
- Detailed logging for each product
- Partial migration support (continues on errors)
- Database rollback if upload fails
- Old files only deleted after successful migration

### Manual Single Product Migration

Via API:
```bash
curl -X POST https://api.kustomkoats.in/api/product-media/migrate/{productId} \
  -H "Authorization: Bearer {token}"
```

Via Admin Dashboard (future):
- Navigate to product edit page
- Click "Migrate Media" button
- System automatically migrates and updates

### Migration Status Tracking

Check migration status:
```bash
# Products with old-style URLs (need migration)
SELECT id, name, sku, images
FROM products
WHERE images::text LIKE '%/uploads/products/%'
  AND sku IS NOT NULL
  AND subcategory_id IS NOT NULL;

# Products with new hierarchical URLs (migrated)
SELECT id, name, sku, images
FROM products
WHERE images::text LIKE '%/uploads/kustom_koats/%';
```

## Security Features

### Path Validation
- ✅ Prevents path traversal attacks
- ✅ Validates file belongs to specified product
- ✅ Sanitizes all filenames
- ✅ Checks category/subcategory ownership

### Authentication
- ✅ All endpoints require admin authentication
- ✅ Token-based authorization
- ✅ FTP credentials never exposed to frontend

### File Validation
- ✅ File type validation (images, videos)
- ✅ File size limits (10MB images, 50MB videos)
- ✅ Extension and MIME type checking
- ✅ Prevents duplicate filenames with timestamps

### Database Validation
- ✅ Verifies product exists before upload
- ✅ Checks subcategory and category relationships
- ✅ Atomic updates (upload + DB update)
- ✅ Transaction safety

## Handling Product Changes

### SKU Change

When a product's SKU changes:

```javascript
// Before update
const oldDetails = {
  categoryId: product.subcategories.category_id,
  subcategoryId: product.subcategory_id,
  sku: product.sku,
};

// Update product SKU
await supabase.from('products').update({ sku: newSku }).eq('id', productId);

// Move files to new location
await fetch('/api/product-media/handle-metadata-change', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    productId,
    oldDetails,
    newDetails: {
      ...oldDetails,
      sku: newSku,
    },
  }),
});
```

### Category/Subcategory Change

Same process as SKU change - the API automatically moves all files to the new hierarchy location.

**Important:** Always call `handle-metadata-change` AFTER updating the database, so the new location can be validated.

## Frontend Integration

### Upload Component Example

```javascript
import { useState } from 'react';

function ProductMediaUpload({ productId }) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (files, mediaType) => {
    setUploading(true);
    const formData = new FormData();
    
    files.forEach(file => {
      formData.append('files', file);
    });
    formData.append('productId', productId);
    formData.append('mediaType', mediaType);

    try {
      const response = await fetch('/api/product-media/upload-multiple', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();
      if (result.success) {
        alert(`Uploaded ${result.uploaded} files`);
        // Refresh product data
      }
    } catch (err) {
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => handleUpload(Array.from(e.target.files), 'images')}
        disabled={uploading}
      />
      {uploading && <p>Uploading...</p>}
    </div>
  );
}
```

### Delete Component Example

```javascript
async function deleteImage(imageUrl, productId) {
  if (!confirm('Delete this image?')) return;

  try {
    const response = await fetch('/api/product-media/delete', {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: imageUrl, productId }),
    });

    if (response.ok) {
      alert('Image deleted');
      // Refresh product data
    }
  } catch (err) {
    alert('Delete failed');
  }
}
```

## Testing Checklist

### Pre-Deployment Testing

- [ ] Run database migration (migration042.sql)
- [ ] Verify FTP credentials in environment variables
- [ ] Test FTP connection with existing ftpStorage service
- [ ] Create test product with valid SKU and subcategory
- [ ] Test single image upload
- [ ] Test multiple image upload
- [ ] Test video upload
- [ ] Test file deletion
- [ ] Test file listing
- [ ] Test migration for single product
- [ ] Verify hierarchical path structure on FTP
- [ ] Check database URLs are updated correctly
- [ ] Test SKU change with file move
- [ ] Test category change with file move
- [ ] Test unauthorized access (non-admin)
- [ ] Test invalid file types
- [ ] Test file size limits
- [ ] Test concurrent uploads

### Post-Deployment Testing

- [ ] Run batch migration script on staging
- [ ] Verify all products migrated successfully
- [ ] Check old files are deleted
- [ ] Test product pages display images correctly
- [ ] Test admin dashboard upload functionality
- [ ] Monitor FTP server disk usage
- [ ] Check error logs for issues
- [ ] Verify no broken image links
- [ ] Test with different browsers
- [ ] Test mobile responsiveness

## Troubleshooting

### Upload Fails

**Error:** "Product not found"
- Verify product ID is correct
- Check product has valid SKU
- Ensure product has subcategory_id assigned

**Error:** "Invalid file type"
- Check file extension matches allowed types
- Verify MIME type is correct
- Try different file format

**Error:** "Failed to create directory"
- Check FTP credentials
- Verify FTP permissions
- Check disk space on FTP server

### Migration Issues

**Some files failed to migrate:**
- Check FTP connection stability
- Verify source files still exist
- Check file permissions
- Review migration log for specific errors
- Re-run migration for failed products only

**Database not updated:**
- Check Supabase service role key
- Verify products table permissions
- Review RLS policies
- Check for database connection errors

### File Not Found After Upload

**Check:**
1. Database has correct URL
2. FTP file actually exists (use FTP client)
3. URL path matches FTP path
4. Public uploads directory is accessible
5. Web server configuration allows access

## Environment Variables

Required in `backend/.env`:

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# FTP Configuration
FTP_HOST=46.202.161.242
FTP_PORT=21
FTP_USER=u901275346.kustomkoats.in
FTP_PASSWORD=your_ftp_password
PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
```

## Performance Considerations

### Upload Optimization
- Files uploaded to memory before FTP transfer
- Max 10 files per batch upload
- 1-second delay between batch migrations
- Concurrent uploads supported

### Storage Optimization
- Unique filenames prevent overwrites
- Timestamps in filenames for versioning
- Old files cleaned up after migration
- Unused directories can be cleaned manually

### Scaling
- Current structure supports millions of products
- UUID-based paths prevent collisions
- Hierarchical structure improves file system performance
- Consider CDN for high-traffic scenarios

## Maintenance

### Regular Tasks

**Weekly:**
- Monitor FTP disk usage
- Check error logs for failed uploads
- Verify backup system includes new structure

**Monthly:**
- Clean up orphaned files (files not in database)
- Optimize database indexes
- Review and archive old migration logs

**Quarterly:**
- Audit file permissions
- Update FTP credentials
- Review and update documentation

### Cleanup Script

```javascript
// Remove orphaned files (files on FTP not in database)
// Run periodically to free up space
```

## Support

For issues or questions:
1. Check this documentation
2. Review error logs in `/var/log/` (backend)
3. Check FTP server logs
4. Contact system administrator

---

**Version:** 1.0  
**Last Updated:** December 2024  
**Author:** Kiro AI Development Team
