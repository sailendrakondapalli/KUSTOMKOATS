# Product Image Upload Workflow Fix

## Problem
When creating a new product, attempting to upload images failed with the error:
```
Product not found: temp-1797267047380
```

## Root Cause
The image upload function was trying to upload images using a temporary product ID (`temp-${Date.now()}`) before the product was saved to the database. The backend FTP upload service needs to look up the product to get the category and subcategory UUIDs for the hierarchical folder structure, but the temporary ID doesn't exist in the database.

## Solution
Changed the workflow to enforce the correct order of operations:

### 1. **Save Product First**
- Product must be saved to the database to get a real UUID before images can be uploaded
- The `handleSubmit` function now updates the form state with the new product ID after creation
- Toast message changed to: "Product created! You can now upload images."

### 2. **Block Image Upload for Unsaved Products**
- Added validation in `handleImageUpload` to check if `form.id` exists
- If no ID exists, shows error: "Please save the product first before uploading images"
- Returns early without attempting upload

### 3. **UI Improvements**
- **Warning Banner**: Added a yellow alert banner in the Images tab for new products:
  > "Save the product first to enable image uploads. Fill in the basic details and click 'Save Product' below."
  
- **Disabled Upload Buttons**: Upload buttons are visually disabled (opacity 0.5, cursor not-allowed) for unsaved products
- **Button Text Change**: Shows "Save first" instead of "Upload" when product has no ID
- **File Input Conditional**: File input element only renders when product has an ID

### 4. **Removed Temporary ID Fallback**
Before:
```javascript
productId: form.id || `temp-${Date.now()}`
```

After:
```javascript
productId: form.id // Now guaranteed to be a real product ID
```

## Workflow for Users

### Creating a New Product
1. Fill in basic product details (name, price, category, etc.)
2. Click "Save Product" button
3. Product is created in database with a real UUID
4. Success message: "Product created! You can now upload images."
5. Navigate to Images tab (warning banner is now gone)
6. Upload images using the now-enabled upload buttons

### Editing an Existing Product
- No change in workflow
- Images can be uploaded immediately since product ID already exists

## Files Modified
- `frontend/src/pages/admin/AdminProductsPage.jsx`
  - Updated `handleImageUpload()` to validate product ID exists
  - Updated `handleSubmit()` to set form ID after product creation
  - Updated Images tab UI to show warning banner for new products
  - Updated upload button styling and behavior based on product ID existence

## Technical Details
The hierarchical FTP folder structure requires:
```
/products/{categoryUUID}/{subcategoryUUID}/{SKU}/{productUUID}/image.webp
```

All UUIDs must be valid database records. The backend route `/api/ftp/upload` looks up the product by ID to retrieve the category and subcategory UUIDs, which is why a real product ID is required.

## Testing Checklist
- [ ] Create a new product without images → Should show warning in Images tab
- [ ] Try to upload image before saving → Should show error toast
- [ ] Save the new product → Should show success message about images
- [ ] Upload image after saving → Should upload successfully with real product UUID
- [ ] Edit existing product → Images should upload without any warnings
- [ ] Verify folder structure on FTP uses proper UUIDs
