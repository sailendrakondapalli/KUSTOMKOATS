# Product Image Storage Documentation

## 📁 Where All Product Images Are Stored

### Storage Location
**All product images are stored on Hostinger FTP server** with a hierarchical folder structure for organization.

---

## 🌐 Public URL Structure

### Base URL
```
https://www.kustomkoats.in/uploads/
```

### Full Hierarchical Path Format
```
https://www.kustomkoats.in/uploads/kustom_koats/{categoryName}/{subcategoryName}/{sku}/{filename}
```

---

## 📂 Folder Hierarchy Breakdown

### Level 1: Base Directory
```
/public_html/uploads/kustom_koats/
```
This is the root folder for all Kustom Koats product media.

### Level 2: Category Folder
```
/public_html/uploads/kustom_koats/{categoryName}/
```
- **Example**: `kustom-koats`, `kustom-signs`, `kustom-wheels`, etc.
- Category names are sanitized (lowercase, spaces replaced with hyphens)

### Level 3: Subcategory Folder
```
/public_html/uploads/kustom_koats/{categoryName}/{subcategoryName}/
```
- **Example**: `real-candy`, `kustom-signatures`, `kustom-kultor`, etc.
- Subcategory names are sanitized (lowercase, spaces replaced with hyphens)

### Level 4: Product SKU Folder
```
/public_html/uploads/kustom_koats/{categoryName}/{subcategoryName}/{sku}/
```
- **Example**: `kk-sig-01`, `kk-candy-02`, etc.
- Each product gets its own folder based on its SKU

### Level 5: Media Files
```
/public_html/uploads/kustom_koats/{categoryName}/{subcategoryName}/{sku}/images/{filename}
/public_html/uploads/kustom_koats/{categoryName}/{subcategoryName}/{sku}/video/{filename}
```

---

## 📸 Example Real Paths

### Example 1: Kustom Signatures Product
```
Category: Kustom Koats
Subcategory: Kustom Signatures
SKU: KK-SIG-001

Image Path:
https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/kustom-signatures/kk-sig-001/images/candy-coating_1735466000_abc123.jpg

FTP Path:
/public_html/uploads/kustom_koats/kustom-koats/kustom-signatures/kk-sig-001/images/candy-coating_1735466000_abc123.jpg
```

### Example 2: Real Candy Product
```
Category: Kustom Koats
Subcategory: Real Candy
SKU: KK-CANDY-001

Image Path:
https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/real-candy/kk-candy-001/images/candy-red_1735466100_def456.jpg

FTP Path:
/public_html/uploads/kustom_koats/kustom-koats/real-candy/kk-candy-001/images/candy-red_1735466100_def456.jpg
```

### Example 3: Video File
```
Category: Kustom Koats
Subcategory: Kustom Kultor
SKU: KK-KULTOR-001

Video Path:
https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/kustom-kultor/kk-kultor-001/video/product-demo_1735466200_ghi789.mp4

FTP Path:
/public_html/uploads/kustom_koats/kustom-koats/kustom-kultor/kk-kultor-001/video/product-demo_1735466200_ghi789.mp4
```

---

## 🗄️ Database Storage

### Products Table
Product images are stored in the **`images`** column (JSONB array) in the **`products`** table:

```json
{
  "id": "uuid-here",
  "name": "Product Name",
  "sku": "KK-SIG-001",
  "subcategory_id": "uuid-here",
  "images": [
    "https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/kustom-signatures/kk-sig-001/images/image1.jpg",
    "https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/kustom-signatures/kk-sig-001/images/image2.jpg"
  ],
  "video_urls": [
    "https://www.kustomkoats.in/uploads/kustom_koats/kustom-koats/kustom-signatures/kk-sig-001/video/demo.mp4"
  ]
}
```

---

## 🔧 Technical Details

### FTP Server Configuration
```javascript
FTP_HOST: 46.202.161.242
FTP_PORT: 21
FTP_USER: u901275346.kustomkoats.in
FTP_UPLOAD_DIR: /public_html/uploads
```

### Supported File Types

**Images:**
- `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.svg`

**Videos:**
- `.mp4`, `.webm`, `.mov`, `.avi`

### File Size Limits
- **Images**: No explicit limit (reasonable sizes)
- **Videos**: 50 MB maximum

---

## 🛠️ Upload API Endpoints

### Upload Single Image/Video
```
POST /api/product-media/upload
```
**Body (multipart/form-data):**
- `file`: The image/video file
- `productId`: UUID of the product
- `mediaType`: Either `"images"` or `"video"`

### Upload Multiple Files
```
POST /api/product-media/upload-multiple
```
**Body (multipart/form-data):**
- `files`: Array of files (max 10)
- `productId`: UUID of the product
- `mediaType`: Either `"images"` or `"video"`

### Delete File
```
DELETE /api/product-media/delete
```
**Body (JSON):**
```json
{
  "url": "https://www.kustomkoats.in/uploads/kustom_koats/...",
  "productId": "uuid-here"
}
```

### List Product Media
```
GET /api/product-media/list/:productId?type=images
```

---

## 📋 Naming Conventions

### Folder Name Sanitization
Category/Subcategory/SKU names are sanitized for use in folder paths:

**Rules:**
1. Convert to lowercase
2. Remove special characters (except spaces and hyphens)
3. Replace spaces with hyphens
4. Replace multiple hyphens with single hyphen
5. Remove leading/trailing hyphens

**Examples:**
- `"Kustom Signatures"` → `"kustom-signatures"`
- `"Real Candy!"` → `"real-candy"`
- `"Kustom  Wheels  2.0"` → `"kustom-wheels-20"`

### File Name Format
```
{sanitized-basename}_{timestamp}_{random-string}.{ext}
```

**Example:**
```
candy-coating_1735466000_a1b2c3d4.jpg
```

---

## 🔄 Automatic Path Updates

The hierarchical storage system automatically handles:

1. **New Products**: Creates folder structure on first upload
2. **Category/Subcategory Name Changes**: Files remain in old path (migration available)
3. **SKU Changes**: Files remain in old path (migration available)
4. **Product Migration**: Manual endpoint available to move files when metadata changes

### Migration Endpoint
```
POST /api/product-media/handle-metadata-change
```
**Body:**
```json
{
  "productId": "uuid-here",
  "oldDetails": {
    "categoryId": "uuid",
    "subcategoryId": "uuid",
    "sku": "OLD-SKU-001"
  },
  "newDetails": {
    "categoryId": "uuid",
    "subcategoryId": "uuid",
    "sku": "NEW-SKU-001"
  }
}
```

---

## 📌 Key Points to Remember

1. ✅ **All product images are on Hostinger FTP**, not Supabase Storage
2. ✅ **Hierarchical structure**: `kustom_koats/{category}/{subcategory}/{sku}/images/`
3. ✅ **Public URL**: `https://www.kustomkoats.in/uploads/{path}`
4. ✅ **Database stores full URLs** in the `images` and `video_urls` JSONB arrays
5. ✅ **Each product has its own folder** identified by SKU
6. ✅ **Automatic organization** based on category/subcategory hierarchy
7. ✅ **Multiple files supported** per product (array of URLs)

---

## 🚀 Frontend Usage

### Upload via Frontend Service
```javascript
import { uploadToHostinger } from '@/services/ftpUploadService';

// Upload product image
const url = await uploadToHostinger(file, 'products', {
  productId: product.id,
  categoryId: product.subcategories.categories.id,
  subcategoryId: product.subcategory_id
});
```

### Display Images
```jsx
{product.images?.map((imageUrl, index) => (
  <img 
    key={index}
    src={imageUrl} 
    alt={`${product.name} - Image ${index + 1}`}
  />
))}
```

---

## 🔍 Troubleshooting

### If images don't load:
1. Check if the product has a subcategory assigned
2. Check if the product has a valid SKU or custom_id
3. Verify the URL format matches: `https://www.kustomkoats.in/uploads/kustom_koats/...`
4. Check FTP server connection and credentials
5. Verify file actually exists on FTP server

### Common Issues:
- **Missing subcategory**: Product must have a subcategory to generate path
- **Missing SKU**: Product must have either `sku` or `custom_id` field set
- **Invalid characters**: Special characters in names are automatically sanitized

---

## 📞 Related Files

**Backend:**
- `/backend/services/hierarchicalFtpStorage.js` - Core FTP storage logic
- `/backend/services/ftpStorage.js` - Legacy flat storage (deprecated)
- `/backend/routes/productMedia.js` - API endpoints for media upload
- `/backend/routes/ftpUpload.js` - Legacy upload endpoint

**Frontend:**
- `/frontend/src/services/ftpUploadService.js` - Upload service
- `/frontend/src/services/storageService.js` - Storage helpers
- `/frontend/src/pages/admin/AdminProductsPage.jsx` - Product management UI

---

**Last Updated:** December 29, 2024
**Documentation Version:** 1.0
