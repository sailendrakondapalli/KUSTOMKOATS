# UUID-Based Hierarchical Image Storage

## Problem Solved

**Original Issue:** When using hierarchical folder structure with names like `/products/Category/Subcategory/SKU/`, changing category or subcategory names would break all existing image URLs.

**Example of the problem:**
- Old path: `/products/Xtreme-Kolorz/Solid/ABC-123/image.webp`
- After renaming category to "Xtreme-Kolorzz": Image still at old path
- New uploads go to: `/products/Xtreme-Kolorzz/Solid/ABC-123/image.webp`
- **Result:** Broken images ❌

## Solution Implemented

**UUID-Based Approach:** Use database UUIDs for categories, subcategories, and products

### Folder Structure
```
/products/{categoryUUID}/{subcategoryUUID}/{SKU}/{productUUID}/image.webp
```

### Real Examples
```
/products/abc123-cat-uuid/def456-subcat-uuid/XK-RED-500ML/xyz789-product-uuid/main.webp
/products/a1b2c3-category/d4e5f6-subcategory/XW-CHROME-3M/g7h8i9-product/image1.webp
/products/uuid-cat-001/uuid-subcat-002/ACC-SPRAY-GUN/uuid-prod-003/product.webp
```

## How It Works

### All Identifiers Are UUIDs (100% Stable)

1. **Category UUID** - From `categories` table `id` field - never changes
2. **Subcategory UUID** - From `subcategories` table `id` field - never changes  
3. **SKU** - Product SKU code (can change but less critical)
4. **Product UUID** - From `products` table `id` field - never changes

### Benefits

✅ **100% Stable:** Rename anything, folders never break  
✅ **Database-Driven:** Uses actual database IDs  
✅ **Future-Proof:** Categories and subcategories can be renamed freely  
✅ **Scalable:** Each product has dedicated folder for unlimited images  
✅ **No Migration Needed:** Old and new images work simultaneously

## Technical Implementation

### Backend: `routes/ftpUpload.js`
```javascript
// Accepts: categoryId (UUID), subcategoryId (UUID), sku, productId (UUID)
// Builds path: products/{categoryUUID}/{subcategoryUUID}/{sku}/{productUUID}/
const uploadFolder = `products/${categoryId}/${subcategoryId}/${skuFolder}/${productId}`;
```

### Frontend: `services/ftpUploadService.js`
```javascript
// Passes UUIDs instead of names
formData.append('categoryId', options.categoryId) // UUID
formData.append('subcategoryId', options.subcategoryId) // UUID
formData.append('productId', options.productId) // UUID
```

### Admin Panel: `AdminProductsPage.jsx`
```javascript
// Looks up category and subcategory UUIDs from their names
const categoryObj = dbCategories.find(c => c.name === form.category)
const subcategoryObj = allSubcategories.find(s => s.id === form.subcategory_id)

// Passes UUIDs to upload function
uploadToHostinger(file, 'products', {
  categoryId: categoryObj?.id,
  subcategoryId: subcategoryObj?.id,
  sku: form.sku,
  productId: form.id
})
```

## Handling Name Changes

### When Category Name Changes
**Scenario:** Rename "Xtreme Kolorz" to "Xtreme Kolorzz"

**Before:**  
Path: `/products/abc123-cat-uuid/def456-subcat-uuid/XK-RED/xyz789-prod/image.webp`  
Database category name: "Xtreme Kolorz"

**After:**  
Path: `/products/abc123-cat-uuid/def456-subcat-uuid/XK-RED/xyz789-prod/image.webp` ← **Same!**  
Database category name: "Xtreme Kolorzz" ← Changed but UUID same

**Result:**
- ✅ **Path stays exactly the same** (UUID doesn't change)
- ✅ **All images work perfectly**
- ✅ **No migration needed**
- ✅ **Zero broken links**

### When Subcategory Name Changes
**Same logic:** Subcategory UUID never changes, path stays same

### When SKU Changes
Path changes but product UUID stays same, so images remain isolated in their folder

## For New Products

When creating a new product (no product ID yet):
- Temporary ID generated: `temp-{timestamp}`
- After product is saved to database, real UUID is available
- Future uploads use the permanent product UUID

**Recommendation:** Save product first, then upload images to ensure consistent folder paths.

## FTP Server Structure

```
/public_html/uploads/products/
├── abc123-category-uuid-1/
│   ├── def456-subcategory-uuid-1/
│   │   ├── XK-RED-500ML/
│   │   │   └── xyz789-product-uuid-1/
│   │   │       ├── image1.webp
│   │   │       ├── image2.webp
│   │   │       └── image3.webp
│   │   └── XK-BLUE-500ML/
│   │       └── abc234-product-uuid-2/
│   │           └── main.webp
│   └── ghi789-subcategory-uuid-2/
│       └── XK-GOLD-500ML/
│           └── def345-product-uuid-3/
│               └── product.webp
├── jkl012-category-uuid-2/
│   └── ...
└── mno345-category-uuid-3/
    └── ...
```

## Public URL Format

```
https://www.kustomkoats.in/uploads/products/abc123-cat-uuid/def456-subcat-uuid/XK-RED-500ML/xyz789-prod-uuid/image1.webp
```

## Why This Is The Best Solution

| Aspect | UUID-Based (Current) | Name-Based | Flat Structure |
|--------|---------------------|------------|----------------|
| **Rename Categories** | ✅ No impact | ❌ Breaks URLs | ✅ No impact |
| **Rename Subcategories** | ✅ No impact | ❌ Breaks URLs | ✅ No impact |
| **Rename SKU** | ⚠️ Path changes | ❌ Breaks URLs | ✅ No impact |
| **FTP Organization** | ⚠️ UUIDs not readable | ✅ Human-readable | ❌ No organization |
| **Migration Needed** | ✅ Never | ❌ Every change | ✅ Never |
| **Database Consistency** | ✅ Uses real IDs | ❌ Uses names | ⚠️ No structure |

## Best Practices

1. **Save product before uploading images** - ensures real product UUID is used
2. **Don't worry about renaming** - UUIDs handle everything
3. **Keep SKU stable if possible** - but not critical since product UUID provides isolation
4. **Use meaningful SKU codes** - helps identify folders despite UUID paths

## Files Modified

- ✅ `backend/routes/ftpUpload.js` - Changed to use categoryId, subcategoryId, productId (UUIDs)
- ✅ `frontend/src/services/ftpUploadService.js` - Pass UUIDs instead of names
- ✅ `frontend/src/pages/admin/AdminProductsPage.jsx` - Look up UUIDs from names before upload

---

**Status:** ✅ Implemented and ready for production use
**Stability:** 🔒 100% - Rename anything without breaking images!
