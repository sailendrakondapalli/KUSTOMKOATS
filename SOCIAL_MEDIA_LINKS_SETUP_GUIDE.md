# 🎥 Social Media Links Feature - Setup Guide

## ✅ What's Been Done

All code changes are complete! Here's what has been implemented:

### 1. **Admin Panel Updates** ✅
- Added "Social Media Demo Links" section in the product form
- Three input fields for Instagram, Facebook, and YouTube links
- Located in the "Technical Details" tab, after the usage steps
- Preview shows which icons will appear on the product page

### 2. **Frontend Display** ✅
- Beautiful social media icon buttons on product detail pages
- Instagram (gradient purple/pink), Facebook (blue), YouTube (red)
- Icons only show when admin provides links
- Each icon opens the social media link in a new tab

### 3. **Database Schema** ⏳ NEEDS TO BE RUN
- SQL migration file created: `ADD_SOCIAL_MEDIA_LINKS.sql`
- Adds `social_media_links` JSONB column to products table

---

## 🚀 Final Step: Add Database Column

You need to run the SQL migration to add the column to your database.

### Option 1: Using Supabase Dashboard (RECOMMENDED)

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project: `gozoxlueuwnyujvvafdl`

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Paste this SQL:**

```sql
-- Add social_media_links column to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS social_media_links JSONB 
DEFAULT '{"instagram": null, "facebook": null, "youtube": null}'::jsonb;

-- Add a comment for documentation
COMMENT ON COLUMN products.social_media_links IS 
'Social media links for product demo/how-to-use videos (Instagram reels, Facebook videos, YouTube videos)';

-- Set default value for existing products
UPDATE products 
SET social_media_links = '{"instagram": null, "facebook": null, "youtube": null}'::jsonb
WHERE social_media_links IS NULL;
```

4. **Run the Query**
   - Click the "Run" button (or press Ctrl+Enter)
   - You should see: "Success. No rows returned"

5. **Verify the Column**
   - Run this test query:
   ```sql
   SELECT id, name, social_media_links 
   FROM products 
   LIMIT 3;
   ```
   - You should see the new `social_media_links` column with default values

### Option 2: Using Command Line

If you have `psql` installed and access to the database:

```bash
psql postgresql://postgres:[your-password]@db.gozoxlueuwnyujvvafdl.supabase.co:5432/postgres < ADD_SOCIAL_MEDIA_LINKS.sql
```

---

## 🧪 Testing the Feature

Once the database column is added, follow these steps:

### 1. **Test Database Access**
```bash
cd backend
node test-social-media-links.js
```

This will:
- ✅ Verify the column exists
- ✅ Test reading data
- ✅ Test updating data
- ✅ Provide a test product link

### 2. **Test Admin Panel**

1. Open admin panel: http://localhost:5173/admin/products
2. Click "Edit" on any product
3. Switch to "Technical Details" tab
4. Scroll down to find "🎥 Social Media Demo Links"
5. Add test links:
   - **Instagram**: `https://www.instagram.com/reel/abc123`
   - **Facebook**: `https://www.facebook.com/watch?v=123456`
   - **YouTube**: `https://www.youtube.com/watch?v=abc123xyz`
6. Save the product

### 3. **View Product Page**

1. Go to the product detail page
2. Scroll down past the "How to Use" section
3. You should see a "🎥 See How It Works" section
4. Social media icon buttons should appear for each link you added
5. Click icons to verify they open the correct links

---

## 📋 Feature Details

### Admin Panel Section

**Location**: Product Form → Technical Details Tab → After Usage Steps

**Fields**:
- 📷 Instagram Reel URL
- 📘 Facebook Video URL  
- 🎬 YouTube Video URL

**Preview**: Shows which icons will appear on the product page

### Product Page Display

**Location**: Product Detail Page → After "How to Use This Product" section

**Conditional Display**:
- Section only shows if at least one link is provided
- Each icon only shows if that specific link is provided
- Icons are clickable and open in new tabs

**Styling**:
- Instagram: Gradient purple/pink background
- Facebook: Blue (#1877F2)
- YouTube: Red (#FF0000)
- Hover effects with smooth transitions

---

## 🗂️ Files Modified

### Backend
- ✅ `ADD_SOCIAL_MEDIA_LINKS.sql` - Database migration
- ✅ `backend/run-social-media-migration.js` - Migration runner
- ✅ `backend/test-social-media-links.js` - Test script

### Frontend
- ✅ `frontend/src/pages/admin/AdminProductsPage.jsx` - Admin form with social media fields
- ✅ `frontend/src/pages/ProductDetailPage.jsx` - Product page with social media icons

---

## 💡 Usage Examples

### Example 1: Product with All Links
```json
{
  "instagram": "https://www.instagram.com/reel/CxYz123",
  "facebook": "https://www.facebook.com/watch?v=123456789",
  "youtube": "https://www.youtube.com/watch?v=abc123xyz"
}
```
→ Shows all 3 icons on product page

### Example 2: Product with Only Instagram
```json
{
  "instagram": "https://www.instagram.com/reel/CxYz123",
  "facebook": null,
  "youtube": null
}
```
→ Shows only Instagram icon

### Example 3: Product with No Links
```json
{
  "instagram": null,
  "facebook": null,
  "youtube": null
}
```
→ Social media section doesn't appear at all

---

## ❓ Troubleshooting

### "Column does not exist" error
- **Cause**: SQL migration hasn't been run yet
- **Fix**: Run the SQL in Supabase Dashboard (see Option 1 above)

### Social media section doesn't show on product page
- **Cause**: No links added in admin panel
- **Fix**: Edit product and add at least one social media link

### Admin form doesn't show social media fields
- **Cause**: Browser cache or server not restarted
- **Fix**: 
  1. Hard refresh browser (Ctrl+Shift+R)
  2. Restart frontend: `npm run dev` in frontend folder

### Icons not clickable
- **Cause**: Invalid URL format
- **Fix**: Ensure URLs start with `https://`

---

## 🎯 Next Steps After Setup

1. ✅ Run SQL migration in Supabase Dashboard
2. ✅ Run test script: `node test-social-media-links.js`
3. ✅ Add links to some products via admin panel
4. ✅ View product pages to see the icons
5. ✅ Share product links with real social media demos

---

## 📞 Support

If you encounter any issues:
1. Check the console for error messages
2. Verify the SQL migration completed successfully
3. Ensure both frontend and backend are running
4. Clear browser cache and try again

---

**Feature Status**: ✅ Code Complete | ⏳ Awaiting Database Migration
