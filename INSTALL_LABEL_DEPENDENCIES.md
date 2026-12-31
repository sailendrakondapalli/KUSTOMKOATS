# Install Label Preview Dependencies

## Quick Install

Run this command in your frontend directory:

```bash
cd frontend
npm install qrcode.react react-barcode
```

## Package Details

### qrcode.react
- **Purpose**: Generate QR codes in React
- **Version**: Latest stable
- **Usage**: QR code display for product data

### react-barcode  
- **Purpose**: Generate barcodes in React
- **Version**: Latest stable
- **Formats**: Code 128, Code 39, EAN-13, UPC-A, etc.
- **Usage**: Barcode display for SKU/product IDs

## Verification

After installation, verify packages are installed:

```bash
npm list qrcode.react react-barcode
```

Expected output:
```
├── qrcode.react@x.x.x
└── react-barcode@x.x.x
```

## Usage

Import in your component:

```javascript
import QRCode from 'qrcode.react'
import Barcode from 'react-barcode'
```

The ProductLabelPreview component is now ready to use!
