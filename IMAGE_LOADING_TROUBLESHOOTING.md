# 🖼️ Production Image Loading Issues - Troubleshooting Guide

## 🔍 Problem: Images Not Loading in Production

Based on your setup, images are stored on Hostinger FTP and accessed via:
**Base URL**: `https://www.kustomkoats.in/uploads/`

---

## 🛠️ **Quick Diagnosis Steps**

### **Step 1: Check What's Actually Failing**

Open your production site in browser:
1. Open **Developer Tools** (F12)
2. Go to **Console** tab
3. Look for errors like:
   - `Failed to load resource: 404` 
   - `CORS error`
   - `net::ERR_NAME_NOT_RESOLVED`

Take a screenshot of any errors and check below for solutions.

---

### **Step 2: Check a Sample Product Image URL**

1. Go to a product page on your production site
2. Right-click on a broken image → **Inspect**
3. Look at the `src` attribute

**Expected URL format**:
```
https://www.kustomkoats.in/uploads/products/product-name.jpg
```

**Common Issues**:
- ❌ `http://` instead of `https://`
- ❌ `localhost` in the URL
- ❌ Double slashes `//uploads//`
- ❌ Missing `/uploads/` path
- ❌ Wrong domain name

---

## 🚨 **Common Causes & Solutions**

### **Issue 1: Images Uploaded to Supabase Storage Instead of Hostinger**

**Symptom**: Image URLs look like:
```
https://gozoxlueuwnyujvvafdl.supabase.co/storage/v1/...
```

**Cause**: Admin uploaded images using Supabase storage instead of FTP.

**Solution**:
1. Re-upload product images from Admin Products page
2. Make sure FTP credentials are configured in backend
3. Check backend `.env` has:
   ```env
   FTP_HOST=46.202.161.242
   FTP_USER=u901275346.kustomkoats.in
   FTP_PASS=your_password
   PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
   ```

---

### **Issue 2: HTTP Mixed Content Error**

**Symptom**: Console shows:
```
Mixed Content: The page was loaded over HTTPS, but requested an insecure resource 'http://...'
```

**Cause**: Image URLs use `http://` instead of `https://`

**Solution**:

**Option A: Update existing product images in database**:
```sql
-- Run in Supabase SQL Editor
UPDATE products 
SET images = (
  SELECT jsonb_agg(
    replace(img::text, '"http://www.kustomkoats.in', '"https://www.kustomkoats.in')::jsonb
  )
  FROM jsonb_array_elements(images) AS img
)
WHERE images::text LIKE '%"http://www.kustomkoats.in%';
```

**Option B: Update FTP storage service**:
Update `backend/services/ftpStorage.js`:
```javascript
const PUBLIC_FILE_URL = process.env.PUBLIC_FILE_URL || 'https://www.kustomkoats.in/uploads';
```

---

### **Issue 3: CORS (Cross-Origin) Error**

**Symptom**: Console shows:
```
Access to image at 'https://www.kustomkoats.in/uploads/...' from origin 'https://kustomkoats-frontend.vercel.app' has been blocked by CORS policy
```

**Cause**: Hostinger server not allowing cross-origin requests.

**Solution**: Add CORS headers to Hostinger `.htaccess` file:

1. Connect to Hostinger FTP
2. Navigate to `/public_html/uploads/`
3. Create/edit `.htaccess` file:
```apache
<IfModule mod_headers.c>
    Header set Access-Control-Allow-Origin "*"
    Header set Access-Control-Allow-Methods "GET, OPTIONS"
    Header set Access-Control-Allow-Headers "Content-Type"
</IfModule>

# Enable image access
<FilesMatch "\.(jpg|jpeg|png|gif|webp|svg|mp4|webm)$">
    Header set Access-Control-Allow-Origin "*"
</FilesMatch>
```

---

### **Issue 4: Images Not Uploaded to FTP**

**Symptom**: 404 errors for image URLs

**Cause**: Images were never uploaded to Hostinger FTP.

**Solution**: Check FTP connection and re-upload images.

**Test FTP Connection**:
```bash
cd backend
node test-ftp.cjs
```

If FTP test fails:
1. Check FTP credentials in `backend/.env`
2. Verify FTP server is accessible: `ping 46.202.161.242`
3. Check Hostinger FTP settings in cPanel

---

### **Issue 5: Wrong File Permissions on Hostinger**

**Symptom**: Images uploaded but return 403 Forbidden

**Cause**: File/folder permissions not set correctly.

**Solution**:

1. Connect to Hostinger via FTP (FileZilla)
2. Navigate to `/public_html/uploads/`
3. Right-click → **File Permissions**
4. Set:
   - **Folders**: `755` (rwxr-xr-x)
   - **Files**: `644` (rw-r--r--)

---

### **Issue 6: Images Loading Locally But Not in Production**

**Symptom**: Images work on `localhost` but not on deployed site.

**Possible Causes**:

**A. Environment Variables Not Set**

Check your production deployment (Vercel/Netlify):
1. Go to project settings
2. Check **Environment Variables**
3. Verify these are set:
   ```
   VITE_API_URL=https://kustomkoats-backend.onrender.com/api
   VITE_SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
   ```

**B. Backend Not Running**

Check if backend is online:
```bash
curl https://kustomkoats-backend.onrender.com/api/health
```

If backend is down:
- Check Render.com dashboard
- Restart backend service
- Check backend logs for errors

---

## 🔧 **Diagnostic Commands**

### **Check if images exist on Hostinger**:
```bash
curl -I https://www.kustomkoats.in/uploads/products/sample-image.jpg
```

**Expected response**: `200 OK`  
**Problem responses**: 
- `404 Not Found` → Image doesn't exist
- `403 Forbidden` → Permission issue
- `Connection timeout` → Server issue

---

### **Check a specific product's images in database**:

Run in Supabase SQL Editor:
```sql
SELECT id, name, images 
FROM products 
WHERE id = 'YOUR_PRODUCT_ID';
```

Check if `images` array contains correct URLs.

---

## 🎯 **Most Likely Solution**

Based on your setup, the most common issue is **Mixed Content (HTTP vs HTTPS)**.

**Quick Fix**:

1. Run this SQL in Supabase:
```sql
UPDATE products 
SET images = (
  SELECT jsonb_agg(
    replace(img::text, '"http://', '"https://')::jsonb
  )
  FROM jsonb_array_elements(images) AS img
);
```

2. Add `.htaccess` to Hostinger (see Issue #3 above)

3. Clear browser cache and test

---

## 🧪 **Test Checklist**

After fixing:

- [ ] Open production site in **Incognito/Private** window
- [ ] Check homepage hero images load
- [ ] Check product listing images load
- [ ] Check product detail page images load
- [ ] Check mobile view (responsive images)
- [ ] Check browser console (no 404 or CORS errors)
- [ ] Test on different browsers (Chrome, Firefox, Safari)

---

## 📸 **To Share With Me**

If images still don't load, send me:

1. **Screenshot of browser console errors** (F12 → Console tab)
2. **Sample broken image URL** (right-click image → Copy image address)
3. **Network tab screenshot** (F12 → Network tab → filter by "img")
4. **Product ID** that has broken images

This will help me diagnose the exact issue!

---

## 🔗 **Quick Links**

- **Hostinger cPanel**: https://hpanel.hostinger.com/
- **Supabase Dashboard**: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl
- **Render Backend**: https://dashboard.render.com/
- **Production Site**: https://www.kustomkoats.in/

---

**Most Common Fix**: Run the SQL command above to update HTTP → HTTPS in image URLs! 🚀
