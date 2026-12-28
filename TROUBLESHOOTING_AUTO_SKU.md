# Auto-SKU Troubleshooting Guide

## ✅ Fixed: Page Loading Error

**Error:** `setDbCategories is not defined`

**Solution:** Added data loading guard in useEffect
- System now waits for categories and subcategories to load before attempting auto-generation
- Page will load normally now

---

## 🚀 Current Status

### What's Working:
✅ Frontend code updated with auto-SKU generation  
✅ Page loads without errors  
✅ Categories loaded with codes (XK, XW, AC)  

### What's Needed:
⏳ Run `SETUP_SUBCATEGORY_CODES.sql` to activate subcategory codes  
⏳ Test creating a product after SQL is run  

---

## 🎯 Testing Steps

### After Running SQL:

1. **Reload the admin page** to clear any cached data

2. **Click "Add Product"**

3. **Select Category**: Xtreme Kolorz
   - Should show (XK) next to name

4. **Select Subcategory**: Any subcategory (e.g., Real Candy)
   - SKU field should auto-fill with format: `RC-001`
   - Product ID should auto-fill with: `XK-RC-001`

5. **If SKU doesn't auto-fill:**
   - Check browser console for errors
   - Verify subcategory codes are set in database:
     ```sql
     SELECT name, subcategory_code FROM subcategories;
     ```

---

## 🔧 Debug Checklist

### SKU Not Auto-Generating:

**Check 1:** Are subcategory codes set?
```sql
SELECT 
  s.name as subcategory,
  s.subcategory_code
FROM subcategories s
WHERE s.subcategory_code IS NOT NULL;
```
Expected: Should see codes like RC, HX, MX, etc.

**Check 2:** Is this a NEW product?
- Auto-generation only works when creating NEW products
- It won't auto-fill when editing existing products

**Check 3:** Browser console errors?
- Open DevTools → Console
- Look for JavaScript errors
- Common issue: Supabase connection or query errors

**Check 4:** Clear the SKU field
- If SKU field has any value (even empty string), it won't auto-generate
- The logic checks: `if (form.id || form.custom_id) return`

---

## 🎓 Expected Behavior

### When Creating a New Product:

**Step 1:** Admin clicks "Add Product"
- Form opens, all fields empty
- SKU: empty
- Product ID: empty

**Step 2:** Admin selects Category (Xtreme Kolorz)
- If NO subcategories exist: SKU auto-fills with XK-001
- If subcategories exist: waits for subcategory selection

**Step 3:** Admin selects Subcategory (Real Candy)
- SKU auto-fills: RC-001 (or RC-002, RC-003 based on existing products)
- Product ID auto-fills: XK-RC-001

**Step 4:** Admin can:
- Accept the auto-generated SKU ✅
- Or manually edit it if needed ✅

---

## 🐛 Common Issues

### Issue 1: SKU shows but Product ID is blank
**Cause:** Category codes not set  
**Fix:** Run `SETUP_CATEGORY_CODES.sql` (should already be done)

### Issue 2: Both SKU and Product ID are blank
**Cause:** Subcategory codes not set  
**Fix:** Run `SETUP_SUBCATEGORY_CODES.sql`

### Issue 3: Page won't load / blank screen
**Cause:** JavaScript error (now fixed)  
**Fix:** Code already updated with proper guards

### Issue 4: SKU generates but wrong format
**Cause:** Subcategory code is incorrect  
**Fix:** Update subcategory code:
```sql
UPDATE subcategories 
SET subcategory_code = 'CORRECT_CODE' 
WHERE id = 'subcategory-uuid';
```

### Issue 5: Duplicate SKU error
**Cause:** Very rare - concurrent creation  
**Fix:** System should auto-increment to next available

---

## 📊 Verification After Setup

Run these queries to verify everything is set up:

### 1. Check all category codes:
```sql
SELECT name, category_code 
FROM categories 
ORDER BY sort_order;
```
Expected output:
```
Xtreme Kolorz → XK
Xtreme Wrap    → XW
Accessories    → AC
```

### 2. Check all subcategory codes:
```sql
SELECT 
  c.name as category,
  s.name as subcategory,
  s.subcategory_code
FROM subcategories s
JOIN categories c ON s.category_id = c.id
ORDER BY c.name, s.name;
```
Expected: All subcategories should have codes (RC, HX, MX, etc.)

### 3. Check product count per subcategory:
```sql
SELECT 
  s.name as subcategory,
  s.subcategory_code,
  COUNT(p.id) as product_count,
  MAX(p.custom_id) as last_sku
FROM subcategories s
LEFT JOIN products p ON p.subcategory_id = s.id
GROUP BY s.name, s.subcategory_code
ORDER BY s.name;
```
This shows how many products exist per subcategory and what the next SKU should be.

---

## 🎉 Success Indicators

You'll know the system is working when:

✅ **Admin panel loads without errors**  
✅ **Categories show codes in parentheses**: "Xtreme Kolorz (XK)"  
✅ **SKU auto-fills** when subcategory is selected  
✅ **Product ID auto-fills** after SKU is generated  
✅ **Number increments** correctly (001, 002, 003...)  
✅ **Product saves** successfully with generated IDs  

---

## 🔄 Next Steps

1. ✅ **Page loads correctly now** (error fixed)
2. ⏳ **Run `SETUP_SUBCATEGORY_CODES.sql`** in Supabase
3. ⏳ **Reload admin page** to clear cache
4. ⏳ **Test creating a product**
5. ✅ **System should work perfectly!**

---

## 📞 Still Having Issues?

If problems persist after following all steps:

1. **Check browser console** for specific error messages
2. **Verify SQL was executed** successfully (no errors)
3. **Clear browser cache** and hard refresh (Ctrl+Shift+R)
4. **Check Supabase logs** for any database errors
5. **Verify products table** has the custom_id column

---

**The fix has been applied. Run the SQL file and test!** ✨
