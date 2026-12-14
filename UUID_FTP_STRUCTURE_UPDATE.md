# Human-Readable FTP Folder Structure - Implementation Complete

## What Changed

Your product media storage now uses **human-readable folder names** while tracking everything via UUIDs internally.

### New Path Format

```
uploads/kustom_koats/{CategoryName}/{SubcategoryName}/{SKU}/image.webp
```

**Example:**
```
uploads/kustom_koats/xtreme-kolorz/solid-colors/xk-red-500ml/image_1234567890_abc123.webp
```

### Key Benefits

✅ **Human-Readable Paths** - Folder names show actual category/subcategory names (like "xtreme-kolorz" instead of UUIDs)

✅ **UUID Tracking** - Backend uses UUIDs to fetch current names from database

✅ **Automatic Path Updates** - When you rename a category/subcategory, the system can automatically move files to the new path

✅ **Simpler Structure** - Removed nested `/media/images/` and `/media/video/` subdirectories

## Technical Changes Made

### File Updated: `backend/services/hierarchicalFtpStorage.js`

1. **Fetch Names via UUIDs**
   - `getProductDetails()` now fetches `categoryName` and `subcategoryName` from database
   - UUIDs are used internally to look up current names

2. **Sanitize Names for Folders**
   - New `sanitizeFolderName()` function converts names to safe folder names
   - Example: "Xtreme Kolorz!" becomes "xtreme-kolorz"

3. **Build Paths with Names**
   - Old: `kustom_koats/{categoryUUID}/{subcategoryUUID}/{sku}/`
   - New: `kustom_koats/{category-name}/{subcategory-name}/{sku}/`

4. **Automatic File Moving**
   - `handleProductPathChange()` moves files when category/subcategory names change
   - Keeps URLs up-to-date with current names

## How It Works

1. **Product Upload**: System queries database with product UUID → gets category/subcategory names → builds path
2. **Name Change**: Client renames "Xtreme Kolorz" to "Premium Kolorz" in database
3. **Auto-Update**: Call `handleProductPathChange()` to move files from old path to new path
4. **URLs Stay Current**: All URLs automatically reflect the new category name

## Example Scenario

**Initial Upload:**
```
Category: "Xtreme Kolorz" (UUID: 4e44a485...)
Subcategory: "Solid Colors" (UUID: bf715317...)
SKU: "XK-RED-500ML"

Path: kustom_koats/xtreme-kolorz/solid-colors/xk-red-500ml/image.jpg
```

**After Name Change:**
```
Category renamed to: "Premium Kolorz"

New Path: kustom_koats/premium-kolorz/solid-colors/xk-red-500ml/image.jpg
```

The system automatically moves files from the old path to the new path!

## Usage in Your Code

```javascript
import { uploadProductMedia, handleProductPathChange } from './services/hierarchicalFtpStorage.js';

// Upload a file (uses current names from database)
const result = await uploadProductMedia(
  fileBuffer,
  productId,     // Product UUID
  'images',      // Media type
  'photo.jpg'    // Original filename
);

// When category/subcategory name changes in database, move the files:
await handleProductPathChange(
  productId,
  { 
    categoryName: 'Xtreme Kolorz',  // Old name
    subcategoryName: 'Solid Colors', 
    sku: 'XK-RED-500ML' 
  },
  { 
    categoryName: 'Premium Kolorz',  // New name
    subcategoryName: 'Solid Colors',
    sku: 'XK-RED-500ML' 
  }
);
```

## Notes

- Folder names are **sanitized** (lowercase, spaces→hyphens, special chars removed)
- UUIDs are used internally to fetch current names from `categories` and `subcategories` tables
- Call `handleProductPathChange()` after updating category/subcategory names to move files
- All existing migration functions remain compatible
