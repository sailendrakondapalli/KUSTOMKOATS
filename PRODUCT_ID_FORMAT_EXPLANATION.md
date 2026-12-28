# Product ID Format: CATEGORY_CODE-SKU_NUMBER

## 🎯 Format Explanation

### Structure:
```
CATEGORY_CODE-SKU_NUMBER
     ↓            ↓
    XK      -   HX-001
```

### Breaking it down:

1. **CATEGORY_CODE** = Parent category's short code
   - Set in the `categories` table
   - Examples: XK, XW, AC, WS

2. **SKU_NUMBER** = The SKU/Custom ID entered by admin
   - Can be any alphanumeric format
   - Recommended format: `SUBCATEGORY-NUMBER`
   - Examples: HX-001, MX-025, PPF-100

---

## 📝 Real Examples

### Example 1: Hyper-X Product in Xtreme Kolors

| Field | Value |
|-------|-------|
| **Parent Category** | Xtreme Kolorz |
| **Category Code** | XK |
| **Subcategory** | Hyper-X |
| **Admin Enters SKU** | HX-001 |
| **Auto-Generated Product ID** | **XK-HX-001** |

✅ **Result:** Product shows as `XK-HX-001` on invoices, orders, and product pages

---

### Example 2: MONO-X Product in Xtreme Kolors

| Field | Value |
|-------|-------|
| **Parent Category** | Xtreme Kolorz |
| **Category Code** | XK |
| **Subcategory** | MONO-X |
| **Admin Enters SKU** | MX-001 |
| **Auto-Generated Product ID** | **XK-MX-001** |

✅ **Result:** Product shows as `XK-MX-001`

---

### Example 3: PPF Product in Xtreme Wrap

| Field | Value |
|-------|-------|
| **Parent Category** | Xtreme Wrap |
| **Category Code** | XW |
| **Subcategory** | Paint Protection Film |
| **Admin Enters SKU** | PPF-100 |
| **Auto-Generated Product ID** | **XW-PPF-100** |

✅ **Result:** Product shows as `XW-PPF-100`

---

## 🎨 Visual Flow

```
Admin Creates Product
        ↓
Selects Category: Xtreme Kolorz (XK)
        ↓
Selects Subcategory: Hyper-X
        ↓
Enters SKU: HX-001
        ↓
System Auto-Generates: XK-HX-001
        ↓
Product ID Saved to Database
        ↓
Shows on Orders, Invoices, Product Pages
```

---

## 🔧 Category Codes Reference

| Category Name | Code | Used For |
|--------------|------|----------|
| **Xtreme Kolorz** | XK | Pearl pigments & custom finishes |
| **Xtreme Wrap** | XW | Vinyl wrap films |
| **Accessories** | AC | Tools & accessories |
| **Wholesale** | WS | Bulk orders |

---

## 📋 SKU Naming Conventions

### Recommended Format for SKUs:

#### Xtreme Kolorz Subcategories:
- **Hyper-X**: `HX-001`, `HX-002`, `HX-003`
- **MONO-X**: `MX-001`, `MX-002`, `MX-003`
- **Chrome Series**: `CR-001`, `CR-002`, `CR-003`
- **Pearl Series**: `PR-001`, `PR-002`, `PR-003`
- **Custom Mix**: `CM-001`, `CM-002`, `CM-003`

#### Xtreme Wrap Subcategories:
- **PPF Films**: `PPF-100`, `PPF-101`, `PPF-102`
- **Vinyl Wrap**: `VW-100`, `VW-101`, `VW-102`
- **Chrome Wrap**: `CW-100`, `CW-101`, `CW-102`

#### Accessories:
- **Tools**: `TOOL-001`, `TOOL-002`
- **Spray Guns**: `GUN-001`, `GUN-002`
- **Protective Gear**: `GEAR-001`, `GEAR-002`

---

## ✅ Validation Rules

The system enforces these rules automatically:

1. ✓ **Category must have a code**: Product ID won't generate without it
2. ✓ **SKU is required**: Admin must enter a SKU
3. ✓ **Product IDs must be unique**: Database prevents duplicates
4. ✓ **Auto-updates**: Changes to category/SKU regenerate the ID
5. ✓ **Format is enforced**: Always `CATEGORY_CODE-SKU`

---

## 🚨 Common Issues & Solutions

### Issue 1: Product ID shows "N/A"
**Cause:** Category doesn't have a `category_code` set  
**Solution:** Run `SETUP_CATEGORY_CODES.sql`

### Issue 2: Product ID shows old format (e.g., "KK-100193")
**Cause:** Category codes weren't set when product was created  
**Solution:** 
1. Run `SETUP_CATEGORY_CODES.sql`
2. Edit the product and save
3. Product ID will auto-regenerate

### Issue 3: "Product ID already exists" error
**Cause:** Another product already uses that exact ID  
**Solution:** Change the SKU to something unique (e.g., HX-001 → HX-002)

---

## 🎯 Key Takeaways

1. **Parent category** determines the **first part** (XK, XW, AC, WS)
2. **Admin-entered SKU** determines the **second part** (HX-001, MX-025, etc.)
3. **System automatically combines** them: `XK-HX-001`
4. **Format is always**: `CATEGORY_CODE-SKU_NUMBER`
5. **Subcategory name** is for organization but **NOT** in the Product ID

---

## 📌 Important Notes

- The **subcategory name** (Hyper-X, MONO-X, etc.) is **NOT** automatically included in the Product ID
- The admin should **manually include** subcategory hints in the SKU (e.g., use `HX-` for Hyper-X products)
- This gives flexibility: admin can use any SKU format they want
- The system **only requires** the category code + whatever SKU the admin enters

---

## 🔄 Migration Path

### For Existing Products:

1. **Run** `SETUP_CATEGORY_CODES.sql` to add codes to categories
2. **Edit** existing products one by one
3. **Update** the SKU field to follow new conventions
4. **Save** - Product ID will auto-regenerate
5. **Verify** the new Product ID looks correct

### Bulk Update (Optional):

```sql
-- Example: Update all Hyper-X products to use new SKU format
UPDATE products 
SET custom_id = 'HX-001' 
WHERE name LIKE '%Hyper-X%' AND id = '<specific-id>';

-- Then trigger Product ID regeneration by updating display_product_id
UPDATE products 
SET display_product_id = 'XK-HX-001' 
WHERE custom_id = 'HX-001' AND category = 'Xtreme Kolorz';
```

---

## ✨ Summary

| Component | Example | Description |
|-----------|---------|-------------|
| **Category** | Xtreme Kolorz | Parent product category |
| **Category Code** | XK | 2-letter abbreviation |
| **Subcategory** | Hyper-X | Product line within category |
| **SKU** | HX-001 | Admin enters this |
| **Product ID** | **XK-HX-001** | Auto-generated result |

**Formula:** `CATEGORY_CODE + "-" + SKU = Product ID`

🎉 **System is ready to use once category codes are set!**
