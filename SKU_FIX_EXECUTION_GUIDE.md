# SKU and Product ID Fix - Execution Guide

## Overview
This guide will help you update all existing products to use the new subcategory code system.

## Prerequisites
✅ Run `UPDATE_SUBCATEGORY_CODES.sql` first to set subcategory codes in the database

## Execution Order

### Method 1: Simple Step-by-Step (RECOMMENDED)
Use `FIX_EXISTING_PRODUCTS_SIMPLE.sql` - Safer, easier to review

**Steps:**
1. Open Supabase SQL Editor
2. Run **STEP 1** to view current products
3. Run **STEP 2** to preview what changes will be made
4. Review the preview carefully
5. Run **STEP 3** through **STEP 11** (one at a time for each subcategory)
6. Run **STEP 12** to verify all updates
7. Run **STEP 13** to check for any issues

### Method 2: Comprehensive Single Run
Use `FIX_EXISTING_PRODUCTS_SKU.sql` - Updates all products at once

**Steps:**
1. Run the **Preview** section (STEP 4) first
2. Review all proposed changes
3. Only then run **STEP 5** to execute updates
4. Run verification queries (STEP 6-8)

## What Changes Will Be Made

### Before:
```
Product: "SAM-500ML"
SKU: SAM-500ML
Product ID: SAM-500ML
```

### After:
```
Product: "SAM-500ML"
SKU: KS-001 (Kustom Signature code)
Product ID: XK-KS-001 (Category-Subcategory-Number)
```

## SKU Format

**New Format:** `{SUBCATEGORY_CODE}-{NUMBER}`

Examples:
- `KS-001` = Kustom Signature product #1
- `RC-025` = Real Candy product #25
- `MX-010` = Mono X product #10

## Product ID Format

**New Format:** `{CATEGORY_CODE}-{SUBCATEGORY_CODE}-{NUMBER}`

Examples:
- `XK-KS-001` = Xtreme Kolorz → Kustom Signature → #1
- `XK-RC-025` = Xtreme Kolorz → Real Candy → #25
- `XW-MX-010` = Xtreme Wrap → Mono X → #10

## Verification Checklist

After running the updates:

- [ ] All products have new SKUs in format `XX-###`
- [ ] All products have new Product IDs in format `XX-XX-###`
- [ ] No duplicate SKUs within same subcategory
- [ ] Sequential numbering starts from 001
- [ ] No NULL or empty SKU/Product ID values

## Rollback Plan

If you need to rollback:

```sql
-- Restore from backup if you made one
-- Or manually update specific products:
UPDATE products 
SET 
    custom_id = 'OLD-SKU',
    product_id = 'OLD-PRODUCT-ID'
WHERE id = 'product-uuid-here';
```

## Common Issues

### Issue 1: Subcategory code is NULL
**Solution:** Run `UPDATE_SUBCATEGORY_CODES.sql` first

### Issue 2: Duplicate SKUs generated
**Solution:** This shouldn't happen with the ROW_NUMBER() approach, but if it does:
```sql
-- Find duplicates
SELECT custom_id, COUNT(*) 
FROM products 
GROUP BY custom_id 
HAVING COUNT(*) > 1;
```

### Issue 3: Category code missing
**Solution:** Ensure all categories have category_code set:
```sql
SELECT name, category_code 
FROM categories 
WHERE category_code IS NULL;
```

## Post-Update Actions

1. **Clear frontend cache** - Refresh admin panel
2. **Test product search** - Ensure products are findable by new SKU
3. **Test order creation** - Verify orders work with new Product IDs
4. **Update any integrations** - If external systems use old SKU format

## Support

If you encounter any issues:
1. Check the verification queries in STEP 12-13
2. Review the preview in STEP 2 before making changes
3. Run queries one subcategory at a time for safer updates
