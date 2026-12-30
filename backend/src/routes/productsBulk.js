import express from 'express'
import multer from 'multer'
import * as XLSX from 'xlsx'
import { supabase } from '../config/supabase.js'
import { authenticateToken, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel'
    ) {
      cb(null, true)
    } else {
      cb(new Error('Only Excel files are allowed'))
    }
  },
})

const VALID_CATEGORIES = ['Xtreme Kolorz', 'Xtreme Wrap', 'Accessories', 'Wholesale']
const DEFAULT_HSN = '32089090'

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return null
  const number = Number(String(value).replace(/,/g, '').trim())
  return Number.isFinite(number) ? number : null
}

const toText = (value) => (value === undefined || value === null ? '' : String(value).trim())

const parseJson = (value, fieldName, rowNum, fallback) => {
  if (value === undefined || value === null || value === '') return fallback
  try {
    return JSON.parse(String(value))
  } catch {
    throw new Error(`Invalid ${fieldName} JSON on row ${rowNum}`)
  }
}

const parseList = (value) =>
  toText(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const parseQuantityMl = (value) => {
  const text = toText(value).toLowerCase()
  const number = toNumber(text.replace(/[^0-9.]/g, ''))
  if (!number) return null
  return text.includes('l') && !text.includes('ml') ? number * 1000 : number
}

const formatVariantName = (value) => {
  const text = toText(value)
  if (!text) return ''
  if (/^\d+(?:\.\d+)?$/.test(text)) return `${text}ml`
  return text
}

const roundMoney = (value) => Math.round(value * 100) / 100

const calculateVariantPrice = (quantityName, basePrice, discountRules, priceType) => {
  const baseQuantity = toNumber(basePrice.base_quantity_ml)
  const baseAmount = toNumber(basePrice[priceType])
  const quantity = parseQuantityMl(quantityName)
  if (!baseQuantity || !baseAmount || !quantity) return baseAmount

  let calculated = (quantity / baseQuantity) * baseAmount
  let discountPercent = 0

  discountRules
    .filter((rule) => toNumber(rule.quantity_ml) && toNumber(rule.discount_percent))
    .sort((a, b) => toNumber(a.quantity_ml) - toNumber(b.quantity_ml))
    .forEach((rule) => {
      discountPercent += Math.floor(quantity / toNumber(rule.quantity_ml)) * toNumber(rule.discount_percent)
    })

  discountPercent = Math.min(discountPercent, 50)
  calculated -= (calculated * discountPercent) / 100
  return roundMoney(calculated)
}

const buildCalculatedVariants = (variantSizes, basePrice, discountRules) => {
  const baseName = `${basePrice.base_quantity_ml}ml`
  const names = [baseName, ...variantSizes.map(formatVariantName).filter(Boolean)]
  const uniqueNames = names.filter((name, index) => names.indexOf(name) === index)

  return uniqueNames.map((name) => ({
    name,
    original_price: calculateVariantPrice(name, basePrice, discountRules, 'original_price'),
    wholesale_price: calculateVariantPrice(name, basePrice, discountRules, 'wholesale_price'),
    dealer_price: calculateVariantPrice(name, basePrice, discountRules, 'dealer_price'),
    price: calculateVariantPrice(name, basePrice, discountRules, 'sale_price'),
  }))
}

const categoryCode = {
  'Xtreme Kolorz': 'XK',
  'Xtreme Wrap': 'XW',
  Accessories: 'AC',
  Wholesale: 'WS',
}

const generateSku = async (subcategoryCode) => {
  if (!subcategoryCode) return null

  const { data: subcategory } = await supabase
    .from('subcategories')
    .select('id, subcategory_code, category_id, categories(name, category_code)')
    .eq('subcategory_code', subcategoryCode)
    .single()

  if (!subcategory) return null

  const { data: existing } = await supabase
    .from('products')
    .select('custom_id')
    .eq('subcategory_id', subcategory.id)
    .not('custom_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1)

  let nextNumber = 1
  const lastSku = existing?.[0]?.custom_id
  const match = lastSku?.match(/-(\d+)$/)
  if (match) nextNumber = Number(match[1]) + 1

  const catName = subcategory.categories?.name
  const catCode = subcategory.categories?.category_code || categoryCode[catName] || 'XX'
  return `KK-${catCode}-${subcategoryCode}-${String(nextNumber).padStart(3, '0')}`
}

const generateProductId = (sku) => (sku ? sku.replace(/[^A-Z0-9]/gi, '').toUpperCase() : null)

const getColumn = (row, ...names) => {
  for (const name of names) {
    if (row[name] !== undefined && row[name] !== '') return row[name]
  }
  return undefined
}

// Generate the template used by the current Add New Product form.
router.get('/template', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const sampleData = [
      {
        'Product Name *': 'Sample Product',
        Description: 'Professional grade automotive product',
        'Category *': 'Xtreme Kolorz',
        'Subcategory Code': 'KS',
        'Stock Quantity': 50,
        'SKU / Custom ID': 'AUTO',
        'Product ID': 'AUTO',
        'HSN/SAC Code': DEFAULT_HSN,
        Brand: 'Kustom Koats',
        Colour: 'Pearl Red',
        Finish: 'Metallic',
        'GTIN/EAN': '',
        'Internal Barcode': '',
        'Barcode Type': 'Code 128',
        'MRP (₹)': 2499,
        Status: 'Active',
        'Tags (comma-separated)': 'paint, automotive, custom',
        'Images (comma-separated URLs)': '',
        'Base Size / Quantity (ML) *': 250,
        'Base Original Price (₹)': 2499,
        'Base Wholesale Price (₹)': 1800,
        'Base Dealer Price (₹)': 1950,
        'Base Sale Price (₹) *': 2200,
        'Discount Rule 1 Quantity (ML)': 500,
        'Discount Rule 1 Percent (%)': 2,
        'Discount Rule 2 Quantity (ML)': 1000,
        'Discount Rule 2 Percent (%)': 3,
        'Variant Sizes (comma-separated)': '500ml, 1000ml, 2000ml',
        'Tech Details Title': 'Why It Performs',
        'Tech Details Description': 'Engineered for professionals and enthusiasts',
        'Usage Steps (JSON)': '[{"step":1,"description":"Clean the surface thoroughly"}]',
        'Instagram URL': '',
        'Facebook URL': '',
        'YouTube URL': '',
        'Technical Bars (JSON)': '[{"title":"Color Vibe","labels":["Warm","Neutral","Cool"],"selected_value":"Cool"}]',
        'Technical Specs (JSON)': '[{"spec_name":"Paint Type","spec_value":"Peelable Paint"}]',
      },
      {
        'Product Name *': 'Sample Product Without Extra Variants',
        Description: 'Product using only its base size',
        'Category *': 'Accessories',
        'Subcategory Code': '',
        'Stock Quantity': 100,
        'SKU / Custom ID': 'AUTO',
        'Product ID': 'AUTO',
        'HSN/SAC Code': DEFAULT_HSN,
        Brand: 'Kustom Koats',
        Colour: '',
        Finish: '',
        'GTIN/EAN': '',
        'Internal Barcode': '',
        'Barcode Type': 'Code 128',
        'MRP (₹)': 999,
        Status: 'Active',
        'Tags (comma-separated)': 'accessory',
        'Images (comma-separated URLs)': '',
        'Base Size / Quantity (ML) *': 100,
        'Base Original Price (₹)': 999,
        'Base Wholesale Price (₹)': 700,
        'Base Dealer Price (₹)': 800,
        'Base Sale Price (₹) *': 899,
        'Discount Rule 1 Quantity (ML)': '',
        'Discount Rule 1 Percent (%)': '',
        'Discount Rule 2 Quantity (ML)': '',
        'Discount Rule 2 Percent (%)': '',
        'Variant Sizes (comma-separated)': '',
        'Tech Details Title': '',
        'Tech Details Description': '',
        'Usage Steps (JSON)': '',
        'Instagram URL': '',
        'Facebook URL': '',
        'YouTube URL': '',
        'Technical Bars (JSON)': '',
        'Technical Specs (JSON)': '',
      },
    ]

    const workbook = XLSX.utils.book_new()
    const productsSheet = XLSX.utils.json_to_sheet(sampleData)
    productsSheet['!cols'] = Object.keys(sampleData[0]).map((header) => ({
      wch: Math.min(Math.max(header.length + 4, 16), 45),
    }))
    XLSX.utils.book_append_sheet(workbook, productsSheet, 'Products')

    const instructions = [
      ['Field', 'Required', 'Description', 'Example'],
      ['Product Name *', 'Yes', 'Name shown to customers.', 'Pearl Blue Metallic'],
      ['Description', 'No', 'Product description.', 'Professional grade automotive finish'],
      ['Category *', 'Yes', `Must be one of: ${VALID_CATEGORIES.join(', ')}`, 'Xtreme Kolorz'],
      ['Subcategory Code', 'No', 'Existing subcategory code. Used for SKU auto-generation.', 'KS'],
      ['Stock Quantity', 'Yes', 'Available stock quantity.', '50'],
      ['SKU / Custom ID', 'No', 'Use AUTO with a subcategory, or enter a custom value.', 'AUTO or KK-XK-KS-001'],
      ['Product ID', 'No', 'Use AUTO to derive the display ID from the SKU.', 'AUTO'],
      ['HSN/SAC Code', 'No', `Tax code. Defaults to ${DEFAULT_HSN}.`, DEFAULT_HSN],
      ['Brand / Colour / Finish', 'No', 'Inventory and product display details.', 'Kustom Koats / Red / Matte'],
      ['GTIN/EAN / Internal Barcode / Barcode Type', 'No', 'Barcode details. Barcode Type defaults to Code 128.', 'Code 128'],
      ['MRP (₹)', 'No', 'Maximum retail price.', '2499'],
      ['Status', 'No', 'Active, Inactive, or Discontinued. Defaults to Active.', 'Active'],
      ['Tags (comma-separated)', 'No', 'Separate tags with commas.', 'paint, automotive'],
      ['Images (comma-separated URLs)', 'No', 'Public image URLs separated by commas. The first image is the main image.', 'https://example.com/product.webp'],
      ['Base Size / Quantity (ML) *', 'Yes', 'Reference quantity used for all price calculations.', '250'],
      ['Base Original Price (₹)', 'No', 'Crossed-out/original price for the base quantity.', '2499'],
      ['Base Wholesale Price (₹)', 'No', 'Wholesaler price for the base quantity.', '1800'],
      ['Base Dealer Price (₹)', 'No', 'Dealer price for the base quantity.', '1950'],
      ['Base Sale Price (₹) *', 'Yes', 'Normal customer sale price for the base quantity.', '2200'],
      ['Discount Rule 1/2 Quantity (ML)', 'No', 'Quantity threshold for cumulative discount.', '500'],
      ['Discount Rule 1/2 Percent (%)', 'No', 'Discount percentage per threshold unit.', '2'],
      ['Variant Sizes (comma-separated)', 'No', 'Additional sizes such as 500ml, 1L, or 2L. The base size is added automatically.', '500ml, 1000ml, 2000ml'],
      ['Tech Details Title / Description', 'No', 'Technical section title and description.', 'Why It Performs'],
      ['Usage Steps (JSON)', 'No', 'Array of {step, description} objects.', '[{"step":1,"description":"Clean surface"}]'],
      ['Instagram / Facebook / YouTube URL', 'No', 'Optional product demonstration links.', 'https://www.youtube.com/watch?v=...'],
      ['Technical Bars (JSON)', 'No', 'Array of {title, labels, selected_value} objects.', '[{"title":"Color Vibe","labels":["Warm","Cool"],"selected_value":"Cool"}]'],
      ['Technical Specs (JSON)', 'No', 'Array of {spec_name, spec_value} objects.', '[{"spec_name":"Coverage","spec_value":"8-10 sq ft"}]'],
    ]
    const instructionsSheet = XLSX.utils.aoa_to_sheet(instructions)
    instructionsSheet['!cols'] = [{ wch: 38 }, { wch: 12 }, { wch: 72 }, { wch: 48 }]
    XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions')

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename=product-upload-template-v2.xlsx')
    res.send(buffer)
  } catch (error) {
    console.error('Template generation error:', error)
    res.status(500).json({ error: 'Failed to generate template' })
  }
})

router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' })
    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' })
    if (!rawData.length) return res.status(400).json({ error: 'Excel file is empty' })

    const results = { total: rawData.length, success: 0, failed: 0, errors: [] }

    for (let index = 0; index < rawData.length; index += 1) {
      const row = rawData[index]
      const rowNum = index + 2

      try {
        const name = toText(getColumn(row, 'Product Name *'))
        const category = toText(getColumn(row, 'Category *'))
        const stockValue = getColumn(row, 'Stock Quantity', 'Stock *')
        const legacyVariants = parseJson(getColumn(row, 'Variants (JSON)'), 'Variants', rowNum, [])
        if (!Array.isArray(legacyVariants)) throw new Error('Variants must be a JSON array')
        const legacyBaseSize = getColumn(row, 'Size') || legacyVariants[0]?.name
        const baseQuantity = toNumber(getColumn(row, 'Base Size / Quantity (ML) *', 'Base Quantity (ML)', 'Base Quantity ML')) || parseQuantityMl(legacyBaseSize)
        const baseSalePrice = toNumber(getColumn(row, 'Base Sale Price (₹) *', 'Price *'))

        if (!name) throw new Error('Product name is required')
        if (!category) throw new Error('Category is required')
        if (!VALID_CATEGORIES.includes(category)) throw new Error(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`)
        if (stockValue === '' || stockValue === undefined || toNumber(stockValue) === null) throw new Error('Stock Quantity is required')
        if (!baseQuantity || baseQuantity <= 0) throw new Error('Base Size / Quantity (ML) is required and must be greater than 0')
        if (!baseSalePrice || baseSalePrice < 0) throw new Error('Base Sale Price is required')

        const basePrice = {
          base_quantity_ml: baseQuantity,
          original_price: toNumber(getColumn(row, 'Base Original Price (₹)', 'Original Price')),
          wholesale_price: toNumber(getColumn(row, 'Base Wholesale Price (₹)', 'Wholesale Price')),
          dealer_price: toNumber(getColumn(row, 'Base Dealer Price (₹)', 'Dealer Price')),
          sale_price: baseSalePrice,
        }

        const discountRules = [1, 2]
          .map((number) => ({
            quantity_ml: toNumber(getColumn(row, `Discount Rule ${number} Quantity (ML)`)),
            discount_percent: toNumber(getColumn(row, `Discount Rule ${number} Percent (%)`)),
          }))
          .filter((rule) => rule.quantity_ml && rule.discount_percent !== null)

        const variantSizes = parseList(getColumn(row, 'Variant Sizes (comma-separated)'))
        const variants = variantSizes.length
          ? buildCalculatedVariants(variantSizes, basePrice, discountRules)
          : legacyVariants.length
            ? legacyVariants.map((variant) => ({
                name: formatVariantName(variant.name),
                original_price: toNumber(variant.original_price),
                wholesale_price: toNumber(variant.wholesale_price),
                dealer_price: toNumber(variant.dealer_price),
                price: toNumber(variant.price),
              }))
            : []

        const subcategoryCode = toText(getColumn(row, 'Subcategory Code'))
        let subcategoryId = null
        let subcategoryName = null
        if (subcategoryCode) {
          const { data: subcategory } = await supabase
            .from('subcategories')
            .select('id, name')
            .eq('subcategory_code', subcategoryCode)
            .single()
          if (subcategory) {
            subcategoryId = subcategory.id
            subcategoryName = subcategory.name
          }
        }

        let sku = toText(getColumn(row, 'SKU / Custom ID', 'SKU')) || null
        if (sku?.toUpperCase() === 'AUTO') sku = await generateSku(subcategoryCode)
        const productIdValue = toText(getColumn(row, 'Product ID'))
        const displayProductId = productIdValue.toUpperCase() === 'AUTO'
          ? generateProductId(sku)
          : productIdValue || null

        const usageSteps = parseJson(getColumn(row, 'Usage Steps (JSON)'), 'Usage Steps', rowNum, [])
        const technicalBars = parseJson(getColumn(row, 'Technical Bars (JSON)'), 'Technical Bars', rowNum, [])
        const technicalSpecs = parseJson(getColumn(row, 'Technical Specs (JSON)'), 'Technical Specs', rowNum, [])
        if (!Array.isArray(usageSteps) || !Array.isArray(technicalBars) || !Array.isArray(technicalSpecs)) {
          throw new Error('Usage Steps, Technical Bars, and Technical Specs must be JSON arrays')
        }

        const productData = {
          name,
          description: toText(getColumn(row, 'Description')) || null,
          price: baseSalePrice,
          original_price: basePrice.original_price,
          wholesale_price: basePrice.wholesale_price,
          dealer_price: basePrice.dealer_price,
          mrp: toNumber(getColumn(row, 'MRP (₹)', 'MRP')),
          category,
          subcategory_id: subcategoryId,
          subcategory: subcategoryName,
          stock: Math.max(0, Math.trunc(toNumber(stockValue))),
          custom_id: sku,
          display_product_id: displayProductId,
          images: parseList(getColumn(row, 'Images (comma-separated URLs)')),
          tags: parseList(getColumn(row, 'Tags (comma-separated)')),
          size: null,
          sku,
          brand: toText(getColumn(row, 'Brand')) || null,
          colour: toText(getColumn(row, 'Colour')) || null,
          finish: toText(getColumn(row, 'Finish')) || null,
          gtin_ean: toText(getColumn(row, 'GTIN/EAN')) || null,
          internal_barcode: toText(getColumn(row, 'Internal Barcode')) || null,
          barcode_type: toText(getColumn(row, 'Barcode Type')) || 'Code 128',
          hsn_code: toText(getColumn(row, 'HSN/SAC Code', 'HSN Code')) || DEFAULT_HSN,
          status: toText(getColumn(row, 'Status')) || 'Active',
          tech_details_title: toText(getColumn(row, 'Tech Details Title')) || null,
          tech_details_description: toText(getColumn(row, 'Tech Details Description')) || null,
          usage_steps: usageSteps,
          social_media_links: {
            instagram: toText(getColumn(row, 'Instagram URL')) || null,
            facebook: toText(getColumn(row, 'Facebook URL')) || null,
            youtube: toText(getColumn(row, 'YouTube URL')) || null,
          },
          base_price: basePrice,
          discount_rules: discountRules,
          has_variants: variants.length > 0,
          variants,
        }

        const { data: product, error: productError } = await supabase
          .from('products')
          .insert(productData)
          .select()
          .single()
        if (productError) throw productError

        if (technicalBars.length) {
          await supabase.from('product_technical_bars').insert(
            technicalBars.map((bar, barIndex) => ({
              product_id: product.id,
              title: bar.title,
              description: bar.description || null,
              labels: bar.labels || [],
              selected_value: bar.selected_value || bar.labels?.[0] || '',
              sort_order: barIndex,
            })),
          )
        }

        if (technicalSpecs.length) {
          await supabase.from('product_specifications').insert(
            technicalSpecs.map((spec, specIndex) => ({
              product_id: product.id,
              spec_name: spec.spec_name,
              spec_value: spec.spec_value,
              sort_order: specIndex,
            })),
          )
        }

        results.success += 1
      } catch (error) {
        results.failed += 1
        results.errors.push({
          row: rowNum,
          product: toText(getColumn(row, 'Product Name *')) || 'Unknown',
          error: error.message,
        })
      }
    }

    res.json(results)
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: error.message || 'Failed to process Excel file' })
  }
})

export default router
