# Product SKU Requirement Fix

## Problem
When uploading product images, the system throws an error:
```
Product {id} has no SKU
```

Even though a SKU was entered in the product form.

## Root Cause
The hierarchical FTP storage system (`backend/services/hierarchicalFtpStorage.js`) queries the database to get the product's SKU for building the folder path:

```
kustom_koats/{categoryName}/{subcategoryName}/{SKU}/filename.webp
```

The error occurs when:
1. A product is saved to the database
2. The SKU field is entered in the form but not saved yet
3. User attempts to upload an image
4. Backend queries the database and finds the product exists but has `sku = null`

## Solution

### Frontend Validation
Added two layers of validation before allowing image upload:

1. **Product ID Check** - Already existed
   - Ensures product is saved to database first
   
2. **SKU/Custom ID Check** - Newly added
   - Checks if `form.sku` or `form.custom_id` exists
   - Shows error: "Please add a SKU or Custom ID and save the product before uploading images"

### UI Improvements

**Warning Banner for New Products:**
```
⚠️ Save the product first to enable image uploads. 
   Fill in the basic details (including SKU) and click "Save Product" below.
```

**Warning Banner for Products Without SKU:**
```
⚠️ SKU or Custom ID required for image uploads. 
   Add a SKU in the Details tab and save the product.
```

## Workflow for Users

### Creating a New Product
1. Go to Admin → Products → Add Product
2. Fill in product details:
   - ✅ **Name** (required)
   - ✅ **Price** (required)
   - ✅ **SKU or Custom ID** (required for images)
   - Category, description, etc.
3. Click "Save Product" button
4. Navigate to Images tab
5. Upload images (now enabled with SKU in database)

### Fixing Existing Product Without SKU
1. Edit the product
2. Go to Details tab
3. Add a SKU or Custom ID
4. Click "Save Product"
5. Go to Images tab
6. Upload images (warning banner will disappear)

## Technical Details

### File Path Structure
The FTP storage uses a hierarchical structure:
```
/public_html/uploads/kustom_koats/{category-name}/{subcategory-name}/{sku}/
```

For example:
```
/public_html/uploads/kustom_koats/xtreme-kolorz/matte-paints/XK-M-001/image_1234567890_abc123.webp
```

### Why SKU is Required
1. **Organization**: Groups all media files for a product together
2. **Stability**: SKUs are unique identifiers that shouldn't change
3. **Human-Readable**: Makes it easy to find files on the FTP server
4. **Migration-Friendly**: If names change, files can be moved automatically

### Database Query
The backend queries the product to get the SKU:

```javascript
const { data, error } = await supabase
  .from('products')
  .select(`
    id,
    sku,
    subcategory_id,
    subcategories (...)
  `)
  .eq('id', productId)
  .single();

if (!data.sku) {
  throw new Error(`Product ${productId} has no SKU`);
}
```

## Code Changes

### frontend/src/pages/admin/AdminProductsPage.jsx

**Added SKU validation in handleImageUpload:**
```javascript
// Check if SKU exists - required for hierarchical FTP folder structure
if (!form.sku && !form.custom_id) {
  toast.error('Please add a SKU or Custom ID and save the product before uploading images')
  return
}
```

**Added conditional warning banner:**
```javascript
{form.id && !form.sku && !form.custom_id && (
  <div style={{ /* warning banner styles */ }}>
    <AlertCircle />
    <p>
      <strong>SKU or Custom ID required</strong> for image uploads. 
      Add a SKU in the Details tab and save the product.
    </p>
  </div>
)}
```

## Alternative Solution (Not Implemented)

### Fallback SKU Generation
Could auto-generate a SKU if none is provided:
```javascript
const sku = form.sku || form.custom_id || `AUTO-${form.id.slice(0, 8)}`;
```

**Pros:**
- Allows image upload without manual SKU entry
- No workflow interruption

**Cons:**
- Auto-generated SKUs are not meaningful
- Harder to organize products on FTP
- May cause confusion in inventory management

**Decision:** Requiring manual SKU entry ensures better data quality and organization.

## Testing Checklist

- [ ] Create new product without SKU → Should show warning, disable upload
- [ ] Create new product with SKU → Should save and allow upload
- [ ] Edit existing product without SKU → Should show warning in Images tab
- [ ] Add SKU to existing product → Warning should disappear after save
- [ ] Upload image with SKU set → Should create correct folder path
- [ ] Verify FTP folder structure matches: `/kustom_koats/{category}/{subcategory}/{sku}/`

## Related Files
- `frontend/src/pages/admin/AdminProductsPage.jsx` - Product form UI
- `backend/services/hierarchicalFtpStorage.js` - FTP storage with SKU validation
- `backend/services/ftpUploadService.js` - Frontend upload service
- `PRODUCT_IMAGE_UPLOAD_FIX.md` - Related documentation for save-first workflow
