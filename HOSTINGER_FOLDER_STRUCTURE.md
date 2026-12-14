# Hostinger FTP Folder Structure Guide

## Overview

The application uses different folder structures depending on the type of content being uploaded to Hostinger FTP.

**Base Upload Directory:** `/public_html/uploads/`

**Public URL Base:** `https://www.kustomkoats.in/uploads/`

---

## 📁 Folder Structure by Content Type

### 1. **Product Images** (Hierarchical Structure) 🎯

**Uses:** Complex hierarchical structure with category, subcategory, SKU, and product UUID

**Path Format:**
```
/public_html/uploads/kustom_koats/{category-name}/{subcategory-name}/{sku}/
```

**Example:**
```
/public_html/uploads/kustom_koats/xtreme-kolorz/matte-paints/XK-M-001/
  ├── image_1234567890_abc123.webp
  ├── image_1234567891_def456.webp
  └── video_1234567892_ghi789.mp4
```

**Public URL:**
```
https://www.kustomkoats.in/uploads/kustom_koats/xtreme-kolorz/matte-paints/XK-M-001/image_1234567890_abc123.webp
```

**Why Hierarchical?**
- ✅ Organizes thousands of product images systematically
- ✅ Easy to find images by category/subcategory
- ✅ Each product has its own folder
- ✅ SKU-based naming is human-readable and stable

**Code Reference:**
- `backend/services/hierarchicalFtpStorage.js` - Main product media handler
- Uses `uploadProductMedia()` function

---

### 2. **Category Banners** (Flat Structure)

**Uses:** Simple flat folder structure

**Path Format:**
```
/public_html/uploads/banners/
```

**Example:**
```
/public_html/uploads/banners/
  ├── category-banner-1234567890.jpg
  ├── category-banner-1234567891.jpg
  └── category-sub-banner-1234567892.jpg
```

**Public URL:**
```
https://www.kustomkoats.in/uploads/banners/category-banner-1234567890.jpg
```

**Used For:**
- Category main banners
- Category sub-banners
- Subcategory banners
- Subcategory sub-banners

**Code Reference:**
- `frontend/src/pages/admin/AdminCategoryBannersPage.jsx`
- `frontend/src/pages/admin/AdminSubcategoryBannersPage.jsx`
- Uses `uploadToHostinger(file, 'banners')`

---

### 3. **Home Page Content** (Flat Structure)

**Path Format:**
```
/public_html/uploads/home/
```

**Example:**
```
/public_html/uploads/home/
  ├── hero-banner-1234567890.jpg
  ├── featured-product-1234567891.jpg
  └── promo-banner-1234567892.jpg
```

**Public URL:**
```
https://www.kustomkoats.in/uploads/home/hero-banner-1234567890.jpg
```

**Used For:**
- Hero banners
- Featured product images
- Promotional banners
- Home page sections

---

### 4. **Category/Subcategory Images** (Flat Structure)

**Path Format:**
```
/public_html/uploads/categories/
```

**Example:**
```
/public_html/uploads/categories/
  ├── category-thumbnail-1234567890.jpg
  ├── subcategory-icon-1234567891.png
  └── category-hero-1234567892.jpg
```

**Public URL:**
```
https://www.kustomkoats.in/uploads/categories/category-thumbnail-1234567890.jpg
```

**Used For:**
- Category thumbnail images
- Subcategory icons
- Category hero images

---

### 5. **Generic/Other Images** (Flat Structure)

**Path Format:**
```
/public_html/uploads/general/
```

**Example:**
```
/public_html/uploads/general/
  ├── about-us-1234567890.jpg
  ├── testimonial-1234567891.jpg
  └── team-member-1234567892.jpg
```

**Used For:**
- About us images
- Testimonials
- Team photos
- Misc content images

---

## 🔄 Comparison Table

| Content Type | Structure | Path Depth | Example Folder |
|-------------|-----------|------------|----------------|
| **Product Images** | Hierarchical | 4 levels | `/kustom_koats/{category}/{subcategory}/{sku}/` |
| **Banners** | Flat | 1 level | `/banners/` |
| **Home Content** | Flat | 1 level | `/home/` |
| **Categories** | Flat | 1 level | `/categories/` |
| **General** | Flat | 1 level | `/general/` |

---

## 📋 Technical Implementation

### Product Images (Hierarchical)

**Service:** `backend/services/hierarchicalFtpStorage.js`

**Function:** `uploadProductMedia(buffer, productId, mediaType, originalFilename)`

**Process:**
1. Query database for product details (SKU, category, subcategory)
2. Sanitize names for folder structure
3. Build path: `kustom_koats/{category}/{subcategory}/{sku}/`
4. Ensure directories exist
5. Upload file with unique timestamp-based filename
6. Return public URL

**Benefits:**
- Automatic folder creation
- Name-based organization (human-readable)
- UUID tracking in database (stable references)
- Automatic migration when product details change

### Other Images (Flat)

**Service:** `backend/services/ftpStorage.js` or `frontend/src/services/ftpUploadService.js`

**Function:** `uploadToHostinger(file, folder)`

**Process:**
1. Accept file and folder name
2. Upload to `/uploads/{folder}/`
3. Use timestamp-based filename
4. Return public URL

**Benefits:**
- Simple and fast
- No database queries needed
- Perfect for single images

---

## 🎯 Why Different Structures?

### Products Need Hierarchy Because:
- ❌ Thousands of images would be chaotic in one folder
- ✅ Category/subcategory grouping makes sense
- ✅ Each product needs its own space
- ✅ Easy to backup/move entire product folders
- ✅ FTP browsing is manageable

### Banners/Other Content Use Flat Because:
- ✅ Relatively few files (dozens, not thousands)
- ✅ No natural hierarchy
- ✅ Faster access (no deep path traversal)
- ✅ Simpler code
- ✅ Easy to manage manually

---

## 🔧 Configuration

All folder structures are configured in:

**Environment Variables:**
```bash
FTP_HOST=46.202.161.242
FTP_PORT=21
FTP_USER=u901275346.kustomkoats.in
FTP_PASSWORD=your-password
PUBLIC_FILE_URL=https://www.kustomkoats.in/uploads
```

**Base Directories:**
- Upload Root: `/public_html/uploads/`
- Product Base: `/public_html/uploads/kustom_koats/`
- Other Content: `/public_html/uploads/{folder}/`

---

## 📝 Best Practices

### For Product Images:
1. ✅ Always ensure product has SKU before uploading
2. ✅ Use hierarchical service (`hierarchicalFtpStorage.js`)
3. ✅ Let the system create folder structure automatically
4. ✅ Store only public URL in database

### For Banners/Other:
1. ✅ Use simple folder names (`banners`, `home`, `categories`)
2. ✅ Use flat structure service (`ftpStorage.js`)
3. ✅ Keep filenames unique with timestamps
4. ✅ Store public URL in database

---

## 🚀 Adding New Content Types

If you need to add a new content type (e.g., blogs, testimonials):

**Option 1: Flat Structure (Recommended for < 1000 images)**
```javascript
await uploadToHostinger(file, 'testimonials')
// Result: /uploads/testimonials/image_1234567890.jpg
```

**Option 2: Custom Hierarchy (For large collections)**
```javascript
// Create new service similar to hierarchicalFtpStorage.js
// Define your own path structure
// Example: /uploads/blogs/{year}/{month}/{slug}/
```

---

## 📊 Current Usage

| Folder | Approx Files | Growth Rate | Structure |
|--------|-------------|-------------|-----------|
| `/kustom_koats/**` | 1000s | High (per product) | Hierarchical |
| `/banners/` | 50-100 | Low | Flat |
| `/home/` | 20-50 | Very Low | Flat |
| `/categories/` | 50-100 | Low | Flat |
| `/general/` | 100-200 | Medium | Flat |

---

## 🔗 Related Documentation

- `PRODUCT_IMAGE_UPLOAD_FIX.md` - Product upload workflow fixes
- `PRODUCT_SKU_REQUIREMENT_FIX.md` - SKU requirement explanation
- `backend/services/hierarchicalFtpStorage.js` - Hierarchical structure implementation
- `backend/services/ftpStorage.js` - Flat structure implementation
