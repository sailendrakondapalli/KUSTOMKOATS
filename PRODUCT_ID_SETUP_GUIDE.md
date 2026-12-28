# Product ID Auto-Generation Setup Guide

## Overview
The system automatically generates Product IDs in the format: **CATEGORY_CODE-SKU_NUMBER**

### Examples:
- `XK-HX-001` = Xtreme Kolors (XK) + SKU HX-001
- `XK-MX-025` = Xtreme Kolors (XK) + SKU MX-025  
- `XW-PPF-100` = Xtreme Wrap (XW) + SKU PPF-100
- `AC-TOOL-050` = Accessories (AC) + SKU TOOL-050

---

## Setup Steps

### Step 1: Run the Category Code Setup SQL

Execute the `SETUP_CATEGORY_CODES.sql` file in your Supabase SQL Editor:

```sql
-- This will add category codes to all main categories:
-- XK = Xtreme Kolors
-- XW = Xtreme Wrap  
-- AC = Accessories
-- WS = Wholesale
```

**To run:**
1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste the contents of `SETUP_CATEGORY_CODES.sql`
4. Click "Run" to execute

### Step 2: Verify Category Codes

After running the SQL, verify that all categories have codes:

```sql
SELECT id, name, category_code, slug, is_active
FROM categories
ORDER BY sort_order;
```

Expected output:
| name | category_code |
|------|---------------|
| Xtreme Kolorz | XK |
| Xtreme Wrap | XW |
| Accessories | AC |
| Wholesale | WS |

---

## How It Works

### Admin Product Creation Flow:

1. **Admin selects Category** → System loads the category's `category_code`
2. **Admin enters SKU** → (e.g., "HX-001")
3. **System auto-generates Product ID** → Combines category code + SKU
4. **Result:** `XK-HX-001` is automatically displayed

### Frontend Implementation:
The admin product form already has the auto-generation logic:
```javascript
// Automatically generates: CATEGORY_CODE-SKU
const generateProductId = (categoryName, sku) => {
  const category = categories.find(c => c.name === categoryName)
  if (!category || !category.category_code) return ''
  return `${category.category_code}-${sku.trim()}`
}
```

### Database Storage:
- Categories have `category_code` field (e.g., "XK", "XW")
- Products have `custom_id` field (the SKU, e.g., "HX-001")
- Products have `display_product_id` field (auto-generated, e.g., "XK-HX-001")

---

## Usage Examples

### Example 1: Xtreme Kolors - Hyper-X Product
1. Category: **Xtreme Kolorz** (code: XK)
2. Subcategory: Hyper-X
3. Admin enters SKU: **HX-001**
4. Auto-generated Product ID: **XK-HX-001** ✓

### Example 2: Xtreme Kolors - MONO-X Product
1. Category: **Xtreme Kolorz** (code: XK)
2. Subcategory: MONO-X
3. Admin enters SKU: **MX-025**
4. Auto-generated Product ID: **XK-MX-025** ✓

### Example 3: Xtreme Wrap - PPF Product
1. Category: **Xtreme Wrap** (code: XW)
2. Subcategory: Paint Protection Film
3. Admin enters SKU: **PPF-100**
4. Auto-generated Product ID: **XW-PPF-100** ✓

---

## SKU Naming Best Practices

The admin should follow these conventions for SKU entry:

### Recommended SKU Format:
**SUBCATEGORY_PREFIX-NUMBER**

Examples:
- Hyper-X products: `HX-001`, `HX-002`, `HX-003`
- MONO-X products: `MX-001`, `MX-002`, `MX-003`
- Chrome products: `CR-001`, `CR-002`, `CR-003`
- PPF products: `PPF-100`, `PPF-101`, `PPF-102`

### Why This Format?
- **Easy to read**: Immediately shows subcategory and sequence
- **Sortable**: Numbers allow logical ordering
- **Scalable**: Can add thousands of products per subcategory
- **Professional**: Looks clean on invoices and orders

---

## Admin UI Flow

When creating a product, the admin will see:

```
Category: [Xtreme Kolorz (XK)] ← Shows category code
Subcategory: [MONO-X]

SKU / Custom ID: [MX-001] ← Admin enters this
✓ Product ID will be: XK-MX-001 ← Real-time preview

Product ID (Auto-generated): [XK-MX-001] ← Final result
Format: CATEGORY_CODE-SKU (e.g., XK-HX-001)
```

---

## Validation Rules

The system enforces these rules:

1. **Category must have a code**: If a category doesn't have a `category_code`, the Product ID won't generate
2. **SKU is required**: Admin must enter a SKU to generate the Product ID
3. **Product IDs are unique**: The database ensures no duplicate Product IDs exist
4. **Category codes are unique**: Each category must have a unique code
5. **Auto-sync**: Product ID updates automatically when category or SKU changes

---

## Troubleshooting

### Product ID shows "N/A" or is empty:
**Cause:** Category doesn't have a `category_code` set  
**Fix:** Run the `SETUP_CATEGORY_CODES.sql` script

### Product ID doesn't update:
**Cause:** Browser cache or state issue  
**Fix:** Refresh the admin page and try again

### "Category code already exists" error:
**Cause:** Trying to assign the same code to multiple categories  
**Fix:** Each category needs a unique code (XK, XW, AC, WS, etc.)

### Product ID format looks wrong:
**Expected:** `XK-HX-001`  
**If you see:** `KK-100193` or similar  
**Cause:** Old data or category codes not set  
**Fix:** 
1. Run `SETUP_CATEGORY_CODES.sql`
2. Edit the product
3. The Product ID will auto-regenerate correctly

---

## Database Schema

### Categories Table:
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  category_code VARCHAR(10) UNIQUE, -- Used for Product ID
  sort_order INTEGER,
  is_active BOOLEAN DEFAULT true
);
```

### Products Table:
```sql
CREATE TABLE products (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  custom_id TEXT, -- The SKU (e.g., "HX-001")
  display_product_id TEXT UNIQUE, -- Auto-generated (e.g., "XK-HX-001")
  category TEXT,
  subcategory_id UUID,
  price DECIMAL,
  stock INTEGER
);
```

---

## API Endpoints

### Get Categories with Codes:
```javascript
GET /api/categories
Response:
[
  { name: "Xtreme Kolorz", category_code: "XK" },
  { name: "Xtreme Wrap", category_code: "XW" }
]
```

### Create Product with Auto-Generated ID:
```javascript
POST /api/products
Request:
{
  "category": "Xtreme Kolorz",
  "custom_id": "HX-001",
  "name": "Hyper-X Red",
  // ... other fields
}

Backend automatically generates:
{
  "display_product_id": "XK-HX-001"
}
```

---

## Summary

✅ **Category codes are set**: XK, XW, AC, WS  
✅ **Admin enters SKU**: e.g., HX-001  
✅ **System auto-generates Product ID**: XK-HX-001  
✅ **Format is enforced**: CATEGORY_CODE-SKU_NUMBER  
✅ **Unique constraint**: No duplicate Product IDs allowed  

**Next Step:** Run `SETUP_CATEGORY_CODES.sql` to activate the system!
