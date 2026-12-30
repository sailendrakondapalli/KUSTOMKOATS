# Subcategory Codes Reference

This document lists all subcategory codes used for automatic SKU generation in the admin panel.

## Code Mapping

| Subcategory Name      | Code | Example SKU |
|-----------------------|------|-------------|
| Kustom Signature      | KS   | KS-001      |
| Real Candy            | RC   | RC-001      |
| Mono X                | MX   | MX-001      |
| Metal X               | ML   | ML-001      |
| Prism X               | PX   | PX-001      |
| Carbon X              | CX   | CX-001      |
| Shift X               | SX   | SX-001      |
| OEM X                 | OX   | OX-001      |
| Hyper X               | HX   | HX-001      |

## How SKU Generation Works

1. **Admin selects a subcategory** when creating/editing a product
2. **System looks up the subcategory_code** from the database
3. **System counts existing products** with that subcategory
4. **System generates next sequential number** with leading zeros (001, 002, etc.)
5. **Final SKU format**: `{CODE}-{NUMBER}` (e.g., KS-001, RC-025)

## Implementation Steps

### Step 1: Update Database
Run the SQL script `UPDATE_SUBCATEGORY_CODES.sql` to set the codes in the database:

```bash
# In Supabase SQL Editor, run:
# UPDATE_SUBCATEGORY_CODES.sql
```

### Step 2: Verify Codes
After running the update, verify all subcategories have correct codes:

```sql
SELECT id, name, subcategory_code, category_id 
FROM subcategories 
WHERE subcategory_code IS NOT NULL
ORDER BY subcategory_code;
```

### Step 3: Test SKU Generation
1. Go to Admin → Products
2. Click "Add Product"
3. Select a category (e.g., "Xtreme Kolorz")
4. Select a subcategory (e.g., "Kustom Signature")
5. Verify SKU auto-generates as "KS-XXX"

## Fallback Behavior

If a subcategory doesn't have a `subcategory_code` set:
- System will auto-generate a code from the subcategory name
- Format: First letters of each word (e.g., "New Series" → "NS")

## Category Codes

For products without subcategories, category codes are used:
- Xtreme Kolorz: XK
- Xtreme Wrap: XW
- Accessories: AC

## Notes

- SKU numbers are **unique per subcategory**, not globally
- Each subcategory has its own counter starting from 001
- Existing products with old SKU formats are not automatically updated
- Admins can manually override the auto-generated SKU if needed
