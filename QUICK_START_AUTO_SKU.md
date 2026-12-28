# Quick Start: Auto-SKU & Product ID

## 🚀 Setup in 2 Steps

### Step 1: Run SQL (5 minutes)
1. Open **Supabase Dashboard** → **SQL Editor**
2. Run **`SETUP_SUBCATEGORY_CODES.sql`**
3. Verify codes are set:
   ```sql
   SELECT 
     c.name as category,
     s.name as subcategory,
     s.subcategory_code
   FROM subcategories s
   JOIN categories c ON s.category_id = c.id
   ORDER BY c.name, s.name;
   ```

### Step 2: Test (2 minutes)
1. Go to `localhost:5173/admin` → Products
2. Click **+ Add Product**
3. Select **Category**: Xtreme Kolorz
4. Select **Subcategory**: Real Candy
5. Watch magic happen:
   - SKU auto-fills: `RC-001` ✨
   - Product ID auto-fills: `XK-RC-001` ✨

---

## 🎯 What You Get

### Before (Manual):
```
Admin Types:
├─ SKU: RC-001 (manual)
└─ Product ID: N/A (auto from SKU)
⏱️ Time: 2-3 minutes
❌ Error-prone
```

### After (Automatic):
```
Admin Selects:
├─ Category: Xtreme Kolorz
└─ Subcategory: Real Candy

System Generates:
├─ SKU: RC-003 ✅ (auto-incremented)
└─ Product ID: XK-RC-003 ✅ (auto-combined)
⏱️ Time: 10 seconds
✅ Perfect every time
```

---

## 📋 Format Examples

| Category | Subcategory | Auto SKU | Auto Product ID |
|----------|-------------|----------|-----------------|
| Xtreme Kolorz | Real Candy | RC-001 | XK-RC-001 |
| Xtreme Kolorz | Hyper-X | HX-001 | XK-HX-001 |
| Xtreme Kolorz | MONO-X | MX-001 | XK-MX-001 |
| Xtreme Wrap | PPF | PPF-100 | XW-PPF-100 |
| Accessories | Tools | TOOL-001 | AC-TOOL-001 |

---

## ✅ Key Features

✓ **Zero manual entry** - Just select category & subcategory  
✓ **Auto-increment** - System counts existing products  
✓ **Always unique** - No duplicate SKUs possible  
✓ **Professional format** - Consistent across all products  
✓ **Fast** - Instant generation  

---

## 🆘 Need Help?

**SKU doesn't auto-fill?**  
→ Run `SETUP_SUBCATEGORY_CODES.sql` first

**Wrong format?**  
→ Check subcategory codes are set in database

**More details?**  
→ Read `AUTO_SKU_GENERATION_GUIDE.md`

---

That's it! Run the SQL and you're done. 🎉
