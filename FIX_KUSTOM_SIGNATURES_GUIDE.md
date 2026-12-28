# Fix Kustom Signatures SKU - Quick Guide

## 🎯 Problem

**Existing products:** Have SKU with "GUN" prefix (GUN-007, GUN-008)  
**New products:** Auto-generate with "KS" prefix (KS-001)  
**Issue:** Inconsistent! Should all use "KS" for Kustom Signatures

---

## ✅ Solution

The system is generating correctly ("KS" for Kustom Signatures)! We just need to update the existing products to match.

---

## 🚀 Quick Fix (5 minutes)

### Step 1: Run the Fix Script

**File:** `FIX_KUSTOM_SIGNATURES_SKU.sql`

**What it does:**
1. Sets subcategory_code to "KS" for Kustom Signatures
2. Updates all existing products from GUN-### to KS-###
3. Renumbers based on creation order
4. Updates Product IDs accordingly

**In Supabase SQL Editor:**
```sql
-- Just run FIX_KUSTOM_SIGNATURES_SKU.sql
-- It will show BEFORE and AFTER results
```

---

## 📊 Expected Results

### Before Fix:
```
Inferno Royale:  GUN-008 → XK-GUN-008
Elysium Royale:  GUN-007 → XK-GUN-007
Celadon Royale:  GUN-006 → XK-GUN-006
```

### After Fix:
```
Celadon Royale:  KS-001 → XK-KS-001  (oldest)
Elysium Royale:  KS-002 → XK-KS-002
Inferno Royale:  KS-003 → XK-KS-003  (newest)
```

### Next New Product:
```
New product: KS-004 → XK-KS-004 ✓
```

---

## 🔍 Check Other Subcategories

If you want to verify all subcategories are correct:

**Run:** `CHECK_AND_FIX_SUBCATEGORY_CODES.sql`

This will show:
- ✓ All subcategories with their codes
- ❌ Any mismatches between subcategory name and products
- 💡 Suggested fixes

---

## ✅ Verification

After running the fix:

```sql
-- Check Kustom Signatures products
SELECT 
  name,
  custom_id as sku,
  display_product_id as product_id
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.name ILIKE '%kustom%signature%'
ORDER BY p.created_at;
```

**Expected:**
```
name            | sku    | product_id
Celadon Royale  | KS-001 | XK-KS-001
Elysium Royale  | KS-002 | XK-KS-002
Inferno Royale  | KS-003 | XK-KS-003
```

---

## 🎓 Why This Happened

**Root Cause:** 
- Existing products were created with "GUN" code (maybe for "Spray Guns" subcategory?)
- Subcategory was renamed or reassigned to "Kustom Signatures"
- New system generates code from subcategory name: "Kustom Signatures" → "KS"
- Old products retained "GUN" prefix

**Solution:**
- Fix script updates all to consistent "KS" format
- Future products auto-generate correctly

---

## 📝 Summary

**Problem:** Inconsistent SKU codes (GUN vs KS)  
**Solution:** Run `FIX_KUSTOM_SIGNATURES_SKU.sql`  
**Result:** All Kustom Signatures products use "KS" prefix  
**Time:** 5 minutes  

**Run it now and you're done!** ✨
