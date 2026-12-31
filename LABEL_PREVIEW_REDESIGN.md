# Product Label Preview Redesign

## Overview
Redesigned the product label preview with separate rounded boxes for QR code and barcode sections, matching your reference design.

## New Component Created

**File**: `frontend/src/components/ProductLabelPreview.jsx`

### Features:
- ✅ **Separate Boxes**: QR code and barcode in individual rounded boxes
- ✅ **Green Borders**: 3px solid green borders (#10B981) like in your reference
- ✅ **Rounded Corners**: 16px border radius for modern look
- ✅ **Product Info**: Shows name, SKU, and price in each box
- ✅ **Labels**: "QR CODE" and "BARCODE" text above each
- ✅ **Print Button**: Built-in print functionality
- ✅ **Responsive**: Side-by-side layout

## Installation

### 1. Install Required Dependencies

```bash
cd frontend
npm install qrcode.react react-barcode
```

### 2. Import Component

In `AdminProductsPage.jsx` or wherever you want to show the label:

```javascript
import ProductLabelPreview from '../../components/ProductLabelPreview'
```

### 3. Use Component

```javascript
<ProductLabelPreview product={form} />
```

## Usage Example

### In Admin Product Form Modal:

```javascript
// Add to your product form modal, after Technical Details tab
{showLabelPreview && (
  <div style={{ marginTop: '24px' }}>
    <ProductLabelPreview 
      product={{
        name: form.name,
        custom_id: form.custom_id,
        price: form.price,
        internal_barcode: form.internal_barcode,
        barcode_type: form.barcode_type
      }}
    />
  </div>
)}
```

### As a Separate Tab:

```javascript
const TABS = [
  { name: 'Basic Info', icon: FileText },
  { name: 'Images', icon: Image },
  { name: 'Technical Details', icon: Settings },
  { name: 'Label Preview', icon: Tag }, // NEW TAB
]

// In tab content:
{selectedTab === 'Label Preview' && (
  <ProductLabelPreview product={form} />
)}
```

## Component Props

| Prop | Type | Description | Required |
|------|------|-------------|----------|
| product | Object | Product data object | Yes |
| product.name | string | Product name | Yes |
| product.custom_id | string | SKU/Product ID | Yes |
| product.price | number | Product price | Yes |
| product.internal_barcode | string | Barcode value | No |
| product.barcode_type | string | 'Code 128' or 'Code 39' | No |

## Design Details

### Layout:
- **Grid**: 2 columns (1fr 1fr) with 16px gap
- **Boxes**: Separate rounded containers for QR and barcode
- **Border**: 3px solid #10B981 (green)
- **Border Radius**: 16px
- **Padding**: 20px inside each box

### Colors:
- **Border**: #10B981 (Green)
- **Product Name**: #000000 (Black)
- **SKU Text**: #666666 (Gray)
- **Price**: #CA2A31 (Red)
- **Labels**: #666666 (Gray, uppercase)
- **Background**: #FFFFFF (White)

### Typography:
- **Product Name**: 16px, Bold, Inter
- **SKU**: 13px, Regular, Inter
- **Price**: 14px, Semibold, Inter
- **Labels**: 11px, Bold, Inter, Uppercase

## QR Code Content

The QR code contains JSON data:
```json
{
  "name": "Product Name",
  "sku": "SKU-001",
  "price": 1500,
  "barcode": "1234567890"
}
```

This can be scanned and parsed by mobile apps or inventory systems.

## Barcode

- Supports **Code 128** and **Code 39** formats
- Uses product's `internal_barcode` or falls back to `custom_id`
- Displays value below barcode
- Width: 2px per bar
- Height: 80px

## Print Functionality

- **Print Button**: Included at bottom of component
- **Print Styles**: Only label content prints, hides other UI
- **Print Command**: `window.print()`

## Customization

### Change Border Color:

```javascript
// In ProductLabelPreview.jsx
border: '3px solid #CA2A31' // Change to red
border: '3px solid #3B82F6' // Change to blue
```

### Change Box Layout:

```javascript
// For vertical stack instead of side-by-side
gridTemplateColumns: '1fr' // Single column
gridTemplateRows: 'auto auto' // Two rows
```

### Add More Fields:

```javascript
<p style={{...}}>
  Batch: {product.batch_number}
</p>
<p style={{...}}>
  MFG: {product.manufacturing_date}
</p>
```

## Testing

1. Open admin panel → Products
2. Click "Add Product" or edit existing product
3. Fill in product details
4. View label preview (add to your desired location)
5. Verify:
   - ✅ Both boxes show with green rounded borders
   - ✅ QR code displays correctly
   - ✅ Barcode displays with correct value
   - ✅ Product info shows in both boxes
   - ✅ Print button works

## Screenshot Comparison

### Before:
- Single gray box with both QR and barcode
- No clear separation
- Basic layout

### After (New Design):
- Two separate green-bordered boxes
- Rounded corners (16px)
- Clear "QR CODE" and "BARCODE" labels
- Professional appearance
- Matches your reference image

## Next Steps

1. Install dependencies: `npm install qrcode.react react-barcode`
2. Import the component in AdminProductsPage
3. Add it to your desired location (tab, modal section, or separate view)
4. Test with sample product data
5. Customize colors/spacing if needed

## Support

The component is fully self-contained and can be easily integrated anywhere in your admin panel where you need to display product labels.
