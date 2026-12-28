# Quick Start: Product ID Auto-Generation

## 🚀 Setup in 3 Steps

### Step 1: Run SQL Setup (5 minutes)
1. Open **Supabase Dashboard** → **SQL Editor**
2. Copy the contents of `SETUP_CATEGORY_CODES.sql`
3. Click **RUN**
4. Verify: Run this query to confirm codes are set:
   ```sql
   SELECT name, category_code FROM categories;
   ```
   
   Expected output:
   ```
   Xtreme Kolorz  → XK
   Xtreme Wrap    → XW
   Accessories    → AC
   Wholesale      → WS
   ```

### Step 2: Test in Admin Panel (2 minutes)
1. Go to `localhost:5173/admin` → **Products** tab
2. Click **+ Add Product**
3. Select **Category**: Xtreme Kolorz
4. Select **Subcategory**: Hyper-X
5. Enter **SKU**: `HX-001`
6. Watch the **Product ID** auto-generate: `XK-HX-001` ✨

### Step 3: Done!
The system is now live. Every new product will auto-generate its Product ID.

---

## 📋 Format Reference

```
XK-HX-001
↓  ↓  ↓
│  │  └─ Number (admin enters)
│  └──── Subcategory hint (admin enters)
└─────── Category code (auto from category)
```

**Admin enters:** `HX-001`  
**System generates:** `XK-HX-001`  

---

## ✅ What You Get

✓ **Automatic Product IDs** - No manual entry needed  
✓ **Consistent Format** - Always `CATEGORY_CODE-SKU`  
✓ **Unique Validation** - Database prevents duplicates  
✓ **Real-time Preview** - See Product ID as you type  
✓ **Professional Invoices** - Clean IDs on all documents  

---

## 📚 More Details

- Full explanation: `PRODUCT_ID_FORMAT_EXPLANATION.md`
- Detailed setup guide: `PRODUCT_ID_SETUP_GUIDE.md`
- SQL file: `SETUP_CATEGORY_CODES.sql`

---

## 🆘 Need Help?

**Product ID shows "N/A"?**  
→ Category codes not set. Run Step 1 again.

**Old products have wrong IDs?**  
→ Edit them in admin panel, they'll auto-regenerate.

**"Product ID already exists" error?**  
→ Change the SKU to make it unique.

---

That's it! You're ready to go. 🎉
