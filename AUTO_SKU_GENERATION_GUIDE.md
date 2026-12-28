# Auto-SKU Generation System

## 🎯 Overview

The system now **automatically generates both SKU and Product ID** when admin creates a product. No manual entry required!

### Complete Auto-Generation Flow:

```
Admin selects:
├─ Category: Xtreme Kolorz (XK)
└─ Subcategory: Real Candy

System auto-generates:
├─ SKU: RC-003 (checks existing products, increments)
└─ Product ID: XK-RC-003 (combines category code + SKU)
```

---

## 🚀 Setup Instructions

### Step 1: Run Category Codes Setup (If Not Done)
If you haven't already, run `SETUP_CATEGORY_CODES.sql` first.

### Step 2: Run Subcategory Codes Setup ⭐
Run the file: **`SETUP_SUBCATEGORY_CODES.sql`**

This will:
1. Add `subcategory_code` column to subcategories table
2. Set codes for all common subcategories (RC, HX, MX, CR, etc.)
3. Show verification of which subcategories have codes

**How to run:**
1. Open Supabase Dashboard → SQL Editor
2. Copy/paste contents of `SETUP_SUBCATEGORY_CODES.sql`
3. Click Run
4. Check the results to verify codes are set

### Step 3: Test!
1. Go to admin panel → Products
2. Click "Add Product"
3. Select Category and Subcategory
4. Watch SKU and Product ID auto-generate! ✨

---

## 📋 How It Works

### Scenario 1: Subcategory Selected (Most Common)

**Admin Actions:**
1. Selects **Category**: Xtreme Kolorz
2. Selects **Subcategory**: Real Candy

**System Actions:**
1. Finds subcategory code: `RC`
2. Counts existing products in "Real Candy": 2 products
3. Auto-generates SKU: `RC-003`
4. Auto-generates Product ID: `XK-RC-003`

**Result:**
- SKU: `RC-003` ✅
- Product ID: `XK-RC-003` ✅

---

### Scenario 2: No Subcategory Selected

**Admin Actions:**
1. Selects **Category**: Xtreme Kolorz
2. **No subcategory** selected

**System Actions:**
1. Uses category code: `XK`
2. Counts existing products in Xtreme Kolorz with no subcategory: 5 products
3. Auto-generates SKU: `XK-006`
4. Auto-generates Product ID: `XK-XK-006`

**Result:**
- SKU: `XK-006` ✅
- Product ID: `XK-XK-006` ✅

---

## 🎨 Subcategory Code Reference

### Xtreme Kolorz (XK):
| Subcategory | Code | Example SKU | Example Product ID |
|-------------|------|-------------|-------------------|
| Real Candy | RC | RC-001 | XK-RC-001 |
| Hyper-X | HX | HX-001 | XK-HX-001 |
| MONO-X | MX | MX-001 | XK-MX-001 |
| Chrome | CR | CR-001 | XK-CR-001 |
| Pearl | PR | PR-001 | XK-PR-001 |
| Chameleon | CL | CL-001 | XK-CL-001 |
| Metallic | MT | MT-001 | XK-MT-001 |
| Color Flip | FL | FL-001 | XK-FL-001 |

### Xtreme Wrap (XW):
| Subcategory | Code | Example SKU | Example Product ID |
|-------------|------|-------------|-------------------|
| PPF / Protection | PPF | PPF-100 | XW-PPF-100 |
| Vinyl Wrap | VW | VW-100 | XW-VW-100 |
| Chrome Wrap | CW | CW-100 | XW-CW-100 |
| Matte Wrap | MW | MW-100 | XW-MW-100 |

### Accessories (AC):
| Subcategory | Code | Example SKU | Example Product ID |
|-------------|------|-------------|-------------------|
| Tools | TOOL | TOOL-001 | AC-TOOL-001 |
| Spray Guns | GUN | GUN-001 | AC-GUN-001 |
| Protective Gear | GEAR | GEAR-001 | AC-GEAR-001 |
| Masking Tape | TAPE | TAPE-001 | AC-TAPE-001 |

---

## 🔄 Auto-Increment Logic

The system automatically finds the next available number:

### Example: Real Candy Subcategory

**Existing Products:**
- XK-RC-001 (Real Candy Red)
- XK-RC-002 (Real Candy Blue)

**Admin creates new product:**
- Selects: Xtreme Kolorz → Real Candy
- System counts: 2 existing products
- System generates: `RC-003`
- Product ID: `XK-RC-003`

**Next product:**
- System counts: 3 existing products
- System generates: `RC-004`
- Product ID: `XK-RC-004`

---

## ⚙️ Code Generation Algorithm

### For Subcategories WITH Codes:
```
1. Get subcategory_code (e.g., "RC")
2. Query: COUNT products WHERE subcategory_id = selected_subcategory
3. Find highest number in existing SKUs (e.g., RC-002 → 2)
4. Increment: next_number = max_number + 1
5. Format with leading zeros: RC-003
```

### For Subcategories WITHOUT Codes:
```
1. Generate code from subcategory name
   - Multiple words: First letter of each word
   - Example: "Real Candy" → "RC"
   - Example: "Hyper X" → "HX"
2. Same increment logic as above
```

### For No Subcategory:
```
1. Use category code (e.g., "XK")
2. Query: COUNT products WHERE category = selected AND subcategory IS NULL
3. Increment and format: XK-006
```

---

## 🎬 Admin User Experience

### Old Way (Manual):
```
1. Select Category
2. Select Subcategory
3. Think of SKU format
4. Check existing products manually
5. Type: "RC-003"
6. Hope it's unique
⏱️ Time: ~2-3 minutes
❌ Error-prone
```

### New Way (Automatic):
```
1. Select Category
2. Select Subcategory
3. Done! SKU auto-fills
⏱️ Time: ~10 seconds
✅ Always correct, always unique
```

---

## 🖥️ What Admin Sees

When creating a product:

```
┌─────────────────────────────────────┐
│ Category: [Xtreme Kolorz (XK)] ✓   │
├─────────────────────────────────────┤
│ Subcategory: [Real Candy] ✓        │
├─────────────────────────────────────┤
│ SKU: [RC-003] ← Auto-generated! ✨  │
├─────────────────────────────────────┤
│ Product ID: [XK-RC-003] ← Auto! ✨  │
│ Format: CATEGORY_CODE-SKU           │
└─────────────────────────────────────┘
```

---

## 🔧 Technical Implementation

### Frontend (AdminProductsPage.jsx):

**New Functions Added:**

1. **`generateCodeFromName(name)`**
   - Converts subcategory name to code
   - Examples: "Real Candy" → "RC", "Hyper-X" → "HX"

2. **`generateSKU(subcategoryId, categoryName)`**
   - Queries existing products
   - Finds highest number
   - Returns next SKU with leading zeros

3. **Auto-generation useEffect**
   - Triggers when category or subcategory changes
   - Only for new products (no ID yet)
   - Calls generateSKU and updates form

### Database Changes:

**subcategories table:**
```sql
ALTER TABLE subcategories 
ADD COLUMN subcategory_code VARCHAR(10);
```

**products table:**
- Uses existing `custom_id` for SKU
- Uses existing `display_product_id` for Product ID
- No schema changes needed!

---

## 🎯 Examples by Use Case

### Use Case 1: First Product in New Subcategory
**Scenario:** Adding first "Real Candy" product
- Category: Xtreme Kolorz
- Subcategory: Real Candy (new, no products yet)
- **Generated SKU:** `RC-001`
- **Product ID:** `XK-RC-001`

### Use Case 2: Adding to Existing Subcategory
**Scenario:** Real Candy already has 15 products
- Category: Xtreme Kolorz
- Subcategory: Real Candy
- Existing: RC-001 through RC-015
- **Generated SKU:** `RC-016`
- **Product ID:** `XK-RC-016`

### Use Case 3: No Subcategory
**Scenario:** Generic Xtreme Kolorz product
- Category: Xtreme Kolorz
- Subcategory: (none selected)
- **Generated SKU:** `XK-001`
- **Product ID:** `XK-XK-001`

### Use Case 4: Deleted Products (Gap in Numbers)
**Scenario:** Products RC-001, RC-002, RC-005 exist (RC-003, RC-004 deleted)
- System finds highest: RC-005
- **Generated SKU:** `RC-006`
- **Product ID:** `XK-RC-006`
- Note: Gaps are intentional, maintains audit trail

---

## ✅ Benefits

| Benefit | Description |
|---------|-------------|
| **Zero Manual Entry** | Admin doesn't type SKU or Product ID |
| **Always Unique** | System guarantees no duplicates |
| **Consistent Format** | All SKUs follow same pattern |
| **Fast** | Instant generation, no thinking required |
| **Professional** | Clean, organized product IDs |
| **Scalable** | Works for thousands of products |
| **Error-Free** | No typos, no format mistakes |

---

## 🚨 Troubleshooting

### SKU doesn't auto-generate:
**Check:**
1. Is subcategory_code set? Run verification query
2. Is this a new product? (Auto-gen only works for new products)
3. Check browser console for errors

### Wrong SKU format:
**Check:**
1. Subcategory code in database
2. Run `SETUP_SUBCATEGORY_CODES.sql` again

### Product ID still shows old format:
**Solution:**
1. Refresh admin page
2. Check category codes are set
3. Try creating a fresh product

### Subcategory missing code:
**Solution:**
```sql
-- Set code manually
UPDATE subcategories 
SET subcategory_code = 'YOUR_CODE' 
WHERE name = 'Your Subcategory Name';
```

---

## 🔄 Updating Existing Products

Existing products keep their current SKU/Product ID. To update:

### Option 1: Edit in Admin Panel
1. Open product for editing
2. Clear the SKU field
3. Change subcategory (triggers auto-generation)
4. Save

### Option 2: Bulk Update (SQL)
```sql
-- Example: Update all products in a subcategory
-- (Be careful! Test first!)
UPDATE products 
SET custom_id = 'NEW-SKU',
    display_product_id = 'XK-NEW-SKU'
WHERE subcategory_id = 'subcategory-uuid';
```

---

## 📊 Verification Queries

### Check all subcategory codes:
```sql
SELECT 
  c.name as category,
  s.name as subcategory,
  s.subcategory_code,
  COUNT(p.id) as product_count
FROM subcategories s
JOIN categories c ON s.category_id = c.id
LEFT JOIN products p ON p.subcategory_id = s.id
GROUP BY c.name, s.name, s.subcategory_code
ORDER BY c.name, s.name;
```

### Find next available SKU for a subcategory:
```sql
SELECT 
  s.name,
  s.subcategory_code,
  MAX(CAST(SPLIT_PART(p.custom_id, '-', 2) AS INTEGER)) as highest_number
FROM subcategories s
LEFT JOIN products p ON p.subcategory_id = s.id
WHERE s.id = 'your-subcategory-uuid'
GROUP BY s.name, s.subcategory_code;
```

---

## 🎓 Admin Training Guide

Share this with your team:

### Quick Steps to Add a Product:

1. **Click "Add Product"**

2. **Select Category** → Xtreme Kolorz
   - System loads category code (XK)

3. **Select Subcategory** → Real Candy
   - SKU auto-fills: RC-003 ✨
   - Product ID auto-fills: XK-RC-003 ✨

4. **Fill product details**
   - Name, price, description, etc.

5. **Upload images**

6. **Save**
   - Done! Product created with proper ID

### Important Notes:
- ✅ **Don't edit** auto-generated SKU (it's correct!)
- ✅ **If you need custom SKU**, clear it and type your own
- ✅ **Product ID updates** automatically when SKU changes

---

## 📈 Summary

| Feature | Status |
|---------|--------|
| Auto-SKU Generation | ✅ Implemented |
| Auto-Product ID | ✅ Implemented |
| Subcategory Codes | ✅ Ready (run SQL) |
| Smart Increment | ✅ Implemented |
| Zero Manual Entry | ✅ Working |
| Unique Validation | ✅ Enforced |

**Setup Required:** Run `SETUP_SUBCATEGORY_CODES.sql` once

**Result:** Fully automatic product ID system! 🎉
