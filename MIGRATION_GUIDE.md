# Complete Migration Guide - Existing Products

## 🎯 Overview

This guide will help you migrate ALL existing products to the new auto-generated SKU and Product ID system.

---

## ⚠️ IMPORTANT - Read First!

### What This Migration Does:
✅ Updates ALL existing products with proper SKU format (RC-001, MX-002, etc.)  
✅ Updates ALL existing products with proper Product ID (XK-RC-001, XK-MX-002, etc.)  
✅ Maintains creation order (first product = 001, second = 002, etc.)  
✅ Groups by subcategory (all Real Candy products get RC-001, RC-002, etc.)  

### What Gets Overwritten:
⚠️ **All existing `custom_id` values will be replaced**  
⚠️ **All existing `display_product_id` values will be replaced**  

**Before running:** If you need to preserve current IDs, make a database backup!

---

## 📋 Migration Steps

### Step 1: Setup Category & Subcategory Codes (If Not Done)

**Run these files IN ORDER:**

1. **`SETUP_CATEGORY_CODES.sql`**
   - Sets: XK, XW, AC, WS

2. **`SETUP_SUBCATEGORY_CODES.sql`**
   - Sets: RC, HX, MX, CR, PPF, VW, etc.

**Verify codes are set:**
```sql
-- Check categories
SELECT name, category_code FROM categories;

-- Check subcategories  
SELECT s.name, s.subcategory_code, c.name as category
FROM subcategories s
JOIN categories c ON s.category_id = c.id;
```

---

### Step 2: Backup Current Data (Optional but Recommended)

```sql
-- Create backup table
CREATE TABLE products_backup AS 
SELECT * FROM products;

-- Verify backup
SELECT COUNT(*) FROM products_backup;
```

---

### Step 3: Run Migration Script

**Run:** `MIGRATE_EXISTING_PRODUCTS.sql`

This will:
1. ✅ Check if codes are set
2. ✅ Update products with subcategories
3. ✅ Update products without subcategories
4. ✅ Handle missing codes
5. ✅ Show verification results

**Expected output:**
```
CATEGORY CODES CHECK
total_categories: 3
categories_with_codes: 3 ✓

SUBCATEGORY CODES CHECK
total_subcategories: 15
subcategories_with_codes: 15 ✓

[Updates applied...]

VERIFICATION:
category        | subcategory | product_count | first_sku | last_sku
Xtreme Kolorz  | Real Candy  | 10           | RC-001    | RC-010
Xtreme Kolorz  | MONO-X      | 5            | MX-001    | MX-005
...
```

---

### Step 4: Verify Results

**Check specific subcategory:**
```sql
SELECT 
  name,
  custom_id as sku,
  display_product_id as product_id,
  created_at
FROM products
WHERE subcategory_id = (
  SELECT id FROM subcategories WHERE name = 'Real Candy'
)
ORDER BY created_at;
```

**Expected:**
```
name                    | sku    | product_id  | created_at
Real Candy Red         | RC-001 | XK-RC-001  | 2024-01-01
Real Candy Blue        | RC-002 | XK-RC-002  | 2024-01-02
Real Candy Green       | RC-003 | XK-RC-003  | 2024-01-03
...
```

---

### Step 5: Reload Admin Page

1. **Hard refresh** admin page: Ctrl+Shift+R
2. **Check products list** - should show new IDs
3. **Edit a product** - should show proper SKU and Product ID

---

## 🎨 Migration Examples

### Example 1: Real Candy Subcategory (10 products)

**Before Migration:**
```
Product 1: custom_id: null, display_product_id: null
Product 2: custom_id: "OLD-123", display_product_id: "KK-100193"
Product 3: custom_id: null, display_product_id: null
...
```

**After Migration:**
```
Product 1 (oldest): RC-001, XK-RC-001
Product 2:          RC-002, XK-RC-002
Product 3:          RC-003, XK-RC-003
...
Product 10:         RC-010, XK-RC-010
```

---

### Example 2: MONO-X Subcategory (5 products)

**After Migration:**
```
Product 1: MX-001, XK-MX-001
Product 2: MX-002, XK-MX-002
Product 3: MX-003, XK-MX-003
Product 4: MX-004, XK-MX-004
Product 5: MX-005, XK-MX-005
```

---

### Example 3: Products Without Subcategory

**After Migration:**
```
Product 1: XK-001, XK-XK-001
Product 2: XK-002, XK-XK-002
```

---

## 🔄 How Future Products Work After Migration

### New Product Creation:

**Admin creates product:**
```
Category: Xtreme Kolorz
Subcategory: Real Candy
(Has 10 existing products: RC-001 through RC-010)
```

**System generates:**
```
SKU: RC-011 ✓ (next in sequence)
Product ID: XK-RC-011 ✓
```

**The system:**
1. Queries: "How many Real Candy products exist?"
2. Finds: RC-010 is the highest
3. Generates: RC-011 (next number)
4. Never reuses deleted numbers (maintains audit trail)

---

## ✅ Post-Migration Checklist

### Verify Everything Works:

- [ ] All existing products have SKUs
- [ ] All existing products have Product IDs
- [ ] SKUs follow format: CODE-### (RC-001, MX-002)
- [ ] Product IDs follow format: CATEGORY-SKU (XK-RC-001)
- [ ] Numbers are sequential per subcategory
- [ ] Creating new product generates next number correctly
- [ ] Editing existing product preserves IDs (unless regenerated)
- [ ] Product IDs show on orders and invoices

---

## 🐛 Troubleshooting

### Issue: Some products still have NULL SKU

**Check:**
```sql
SELECT id, name, category, subcategory_id
FROM products
WHERE custom_id IS NULL;
```

**Fix:**
1. Check if category/subcategory codes are set
2. Re-run migration script
3. Or manually update:
```sql
UPDATE products 
SET custom_id = 'CODE-001'
WHERE id = 'product-uuid';
```

---

### Issue: Duplicate SKUs detected

**Check:**
```sql
SELECT custom_id, COUNT(*)
FROM products
GROUP BY custom_id
HAVING COUNT(*) > 1;
```

**This shouldn't happen if migration ran correctly!**

**Fix:**
```sql
-- Re-run the migration script
-- It will reassign all numbers in order
```

---

### Issue: Wrong numbering order

**Problem:** Products are numbered out of creation order

**Cause:** Migration uses `created_at` timestamp

**Check:**
```sql
SELECT 
  name,
  custom_id,
  created_at
FROM products
WHERE subcategory_id = 'subcategory-uuid'
ORDER BY created_at;
```

**Fix:** Migration is working correctly - numbers are based on when products were added to database, not any other order.

---

## 📊 Verification Queries

### Count products per subcategory:
```sql
SELECT 
  s.name as subcategory,
  s.subcategory_code,
  COUNT(p.id) as total_products,
  MIN(p.custom_id) as first_sku,
  MAX(p.custom_id) as last_sku
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
GROUP BY s.name, s.subcategory_code
ORDER BY s.name;
```

### Find products with old format IDs:
```sql
SELECT 
  id,
  name,
  custom_id,
  display_product_id
FROM products
WHERE 
  custom_id NOT LIKE '%-%'  -- Old format (no dash)
  OR display_product_id NOT LIKE '%-%-%';  -- Old format
```

### Check for gaps in numbering:
```sql
-- For specific subcategory
WITH numbered AS (
  SELECT 
    custom_id,
    CAST(SPLIT_PART(custom_id, '-', 2) AS INTEGER) as num
  FROM products
  WHERE subcategory_id = 'subcategory-uuid'
  ORDER BY num
)
SELECT 
  num,
  num - LAG(num) OVER (ORDER BY num) as gap
FROM numbered
WHERE num - LAG(num) OVER (ORDER BY num) > 1;
```

---

## 🎯 Summary

### What You Accomplished:

✅ **All existing products updated** with proper SKU format  
✅ **All existing products updated** with proper Product ID  
✅ **Sequential numbering** maintained per subcategory  
✅ **Future products** will auto-increment correctly  
✅ **Consistent format** across entire product catalog  

### Next Steps:

1. ✅ Verify migration results
2. ✅ Test creating new products
3. ✅ Train admin team on new system
4. ✅ Update any external systems that reference Product IDs

---

## 🎓 Admin Team Training

### Key Points to Share:

1. **All products now have proper SKU and Product ID**
   - Format: RC-001, MX-002, etc.

2. **New products auto-generate**
   - Just select category and subcategory
   - System assigns next available number

3. **Can regenerate if needed**
   - Use "🔄 Regenerate" button in product edit form
   - Useful if subcategory was changed

4. **Numbers never repeat**
   - System tracks all existing products
   - Deleted product numbers are not reused

5. **Manual override still possible**
   - Can type custom SKU if needed
   - Product ID updates automatically

---

**Migration Complete!** Your product catalog is now properly organized. 🎉
