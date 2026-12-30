# Bulk Product Upload Guide (Current Format)

The Admin â†’ Products page provides a **Bulk Product Upload** section. Download the template from that page, fill one product per row, and upload the completed `.xlsx` or `.xls` file.

## Workbook sheets

The generated workbook contains:

- **Products**: the data sheet. Keep the header names unchanged.
- **Instructions**: field descriptions and examples.

## Current columns

### Required product fields

- **Product Name \***: the customer-facing product name.
- **Category \***: one of `Xtreme Kolorz`, `Xtreme Wrap`, `Accessories`, or `Wholesale`.
- **Stock Quantity**: available stock quantity.
- **Base Size / Quantity (ML) \***: the reference quantity used to calculate all variant prices.
- **Base Sale Price (â‚¹) \***: the normal customer price for the base quantity.

### Product and inventory details

- **Description**
- **Subcategory**: an existing subcategory name or code. For example, use `Kustom Signatures` (or the legacy spelling `Kustom Signature`) or `KS`. It is also used when generating an automatic SKU.
- **SKU / Custom ID**: use `AUTO` to generate a SKU when a valid subcategory code is supplied, or enter a custom value.
- **Product ID**: use `AUTO` to generate the display product ID from the SKU, or enter a custom value.
- **HSN/SAC Code**: defaults to `32089090` when blank.
- **Brand**
- **Colour**
- **Finish**
- **GTIN/EAN**
- **Internal Barcode**
- **Barcode Type**: defaults to `Code 128`.
- **MRP (â‚¹)**
- **Status**: `Active`, `Inactive`, or `Discontinued`. Defaults to `Active`.
- **Tags (comma-separated)**
- **Images (comma-separated URLs)**: public image URLs; the first URL is used as the main image.

### Base pricing

The current product form uses a base quantity and four base prices:

- **Base Size / Quantity (ML) \***
- **Base Original Price (â‚¹)**
- **Base Wholesale Price (â‚¹)**
- **Base Dealer Price (â‚¹)**
- **Base Sale Price (â‚¹) \***

The normal, wholesaler, dealer, and original prices for additional variants are calculated proportionally from these base values.

### Discount rules

The product form supports up to two cumulative quantity discount rules:

- **Discount Rule 1 Quantity (ML)**
- **Discount Rule 1 Percent (%)**
- **Discount Rule 2 Quantity (ML)**
- **Discount Rule 2 Percent (%)**

For example, a 500 ml rule with 2% applies 2% for one 500 ml unit, 4% for two units, and so on. The total discount is capped at 50%, matching the admin form calculation.

### Variants

- **Variant Sizes (comma-separated)**: enter additional sizes such as `500ml, 1000ml, 2000ml` or `0.5L, 1L`.

The base size is automatically included as the first variant. Variant prices are calculated from the base pricing and discount rules. Do not enter variant prices manually in the new format.

### Technical and social fields

- **Tech Details Title**
- **Tech Details Description**
- **Usage Steps (JSON)**: an array of `{ "step": 1, "description": "..." }` objects.
- **Instagram URL**
- **Facebook URL**
- **YouTube URL**
- **Technical Bars (JSON)**: an array of `{ "title": "...", "labels": ["..."], "selected_value": "..." }` objects.
- **Technical Specs (JSON)**: an array of `{ "spec_name": "...", "spec_value": "..." }` objects.

Leave JSON columns blank when the product does not use that feature. JSON must use double quotes and valid array syntax.

## Example pricing row

For a base quantity of `250` ml:

- Base Sale Price: `2200`
- Base Wholesale Price: `1800`
- Base Dealer Price: `1950`
- Variant Sizes: `500ml, 1000ml`

The importer creates the 250 ml base variant and calculates the 500 ml and 1000 ml prices automatically.

## Upload behavior

- Maximum file size is 10 MB.
- Each row is processed independently.
- Successful rows are inserted even when another row fails.
- The result panel reports total, successful, and failed rows, including row-specific error messages.
- A valid `Subcategory Code` is needed for automatic SKU generation.
- Blank image URLs are ignored.

The importer also accepts several legacy column names, but newly downloaded templates should use the current format above. In particular, do not use the old `Price *` and manual `Variants (JSON)` fields unless you are intentionally uploading an older-format file.

