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

  discountRules.slice(0, 1)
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

const subcategoryCode = {
  'Kustom Signature': 'KS',
  'Kustom Signatures': 'KS',
  'Kustom Sigunatures': 'KS', // Handle typo in database
  'Real Candy': 'RC',
  'Mono X': 'MX',
  'MONO-X': 'MX',
  'Metal X': 'ML',
  'METAL-X': 'ML',
  'Prism X': 'PX',
  'PRISM-X': 'PX',
  'Carbon X': 'CX',
  'CARBON-X': 'CX',
  'Shift X': 'SX',
  'SHIFT-X': 'SX',
  'OEM X': 'OX',
  'OEM-X': 'OX',
  'Hyper X': 'HX',
  'HYPER-X': 'HX',
}
const VALID_SUBCATEGORY_NAMES = Object.keys(subcategoryCode)

const normalizeSubcategoryValue = (value) => toText(value).toLowerCase().replace(/\s+/g, ' ')

const findConfiguredSubcategoryName = (value) => {
  const normalizedValue = normalizeSubcategoryValue(value)
  if (!normalizedValue) return null

  const nameMatch = VALID_SUBCATEGORY_NAMES.find(
    (nameValue) => normalizeSubcategoryValue(nameValue) === normalizedValue,
  )
  if (nameMatch) return nameMatch

  const codeMatch = Object.entries(subcategoryCode).find(
    ([, code]) => code.toLowerCase() === normalizedValue,
  )
  return codeMatch?.[0] || null
}

const getSubcategoryCode = (subcategoryName, existingCode = '') => {
  const normalizedName = toText(subcategoryName)
  const configuredCode = Object.entries(subcategoryCode).find(
    ([name]) => name.toLowerCase() === normalizedName.toLowerCase(),
  )?.[1]
  return configuredCode || toText(existingCode).toUpperCase()
}

const generateSku = async (subcategoryCodeValue, subcategoryId = null) => {
  if (!subcategoryCodeValue && !subcategoryId) return null

  let resolvedSubcategoryId = subcategoryId
  if (!resolvedSubcategoryId && subcategoryCodeValue) {
    const { data: subcategory } = await supabase
      .from('subcategories')
      .select('id')
      .eq('subcategory_code', subcategoryCodeValue)
      .single()
    resolvedSubcategoryId = subcategory?.id || null
  }

  if (!resolvedSubcategoryId) return null

  const { data: existing } = await supabase
    .from('products')
    .select('custom_id')
    .eq('subcategory_id', resolvedSubcategoryId)
    .not('custom_id', 'is', null)
  const prefix = `${subcategoryCodeValue}-`.toUpperCase()
  const maxExistingNumber = (existing || []).reduce((max, product) => {
    const customId = toText(product.custom_id).toUpperCase()
    if (!customId.startsWith(prefix)) return max
    const number = Number(customId.slice(prefix.length))
    return Number.isInteger(number) && number > max ? number : max
  }, 0)

  const nextNumber = maxExistingNumber + 1

  return `${subcategoryCodeValue}-${String(nextNumber).padStart(3, '0')}`
}

const getCategoryCode = (categoryName) => {
  const normalizedName = toText(categoryName)
  return categoryCode[normalizedName] || normalizedName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 5)
}

const generateProductId = (categoryName, sku) => {
  const categoryCodeValue = getCategoryCode(categoryName)
  const skuValue = toText(sku).toUpperCase()
  return categoryCodeValue && skuValue ? `${categoryCodeValue}-${skuValue}` : null
}

const getColumn = (row, ...names) => {
  for (const name of names) {
    if (row[name] !== undefined && row[name] !== '') return row[name]
  }
  return undefined
}

// Generate the template used by the current Add New Product form.
router.get('/template', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const headers = [
      'Product Name *', 'Description', 'Category *', 'Subcategory', 'Stock Quantity',
      'SKU / Custom ID', 'SKU', 'Product ID', 'HSN/SAC Code', 'Brand', 'Colour', 'Finish',
      'GTIN/EAN', 'Internal Barcode', 'Barcode Type', 'MRP (₹)', 'Status',
      'Tags (comma-separated)', 'Images (comma-separated URLs)', 'Base Size / Quantity (ML) *',
      'Base Original Price (₹)', 'Base Wholesale Price (₹)', 'Base Dealer Price (₹)',
      'Base Sale Price (₹) *', 'Discount Quantity (ML)', 'Discount Percent per Unit (%)',
      'Variant Sizes (comma-separated)', 'Tech Details Title', 'Tech Details Description',
      'Usage Steps (JSON)', 'Instagram URL', 'Facebook URL', 'YouTube URL',
      'Technical Bars (JSON)', 'Technical Specs (JSON)',
    ]

    const workbook = XLSX.utils.book_new()
    const productsSheet = XLSX.utils.aoa_to_sheet([headers])
    productsSheet['!cols'] = headers.map((header) => ({
      wch: Math.min(Math.max(header.length + 4, 16), 45),
    }))
    XLSX.utils.book_append_sheet(workbook, productsSheet, 'Products')


    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename=product-upload-template-v4.xlsx')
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
    const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' }).filter((row) =>
      Object.values(row).some((value) => toText(value) !== ''),
    )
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

        const discountQuantity = toNumber(getColumn(
          row,
          'Discount Quantity (ML)',
          'Discount Rule 1 Quantity (ML)',
        ))
        const discountPercent = toNumber(getColumn(
          row,
          'Discount Percent per Unit (%)',
          'Discount Rule 1 Percent (%)',
        ))
        const discountRules = discountQuantity && discountPercent !== null
          ? [{ quantity_ml: discountQuantity, discount_percent: discountPercent }]
          : []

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

        const subcategoryInput = toText(getColumn(row, 'Subcategory', 'Subcategory Name', 'Subcategory Code'))
        let subcategoryId = null
        let subcategoryName = null
        let subcategoryCodeValue = ''
        if (subcategoryInput) {
          const approvedSubcategoryName = findConfiguredSubcategoryName(subcategoryInput)
          if (!approvedSubcategoryName) {
            throw new Error(`Subcategory must be a configured name or code (for example: Kustom Signatures or KS)`)
          }

          let { data: subcategory } = await supabase
            .from('subcategories')
            .select('id, name, subcategory_code')
            .ilike('name', approvedSubcategoryName)
            .limit(1)
            .maybeSingle()

          // Handle variations like "Kustom Signature" vs "Kustom Signatures" vs "Kustom Sigunatures"
          if (!subcategory && approvedSubcategoryName.toLowerCase().includes('kustom')) {
            ({ data: subcategory } = await supabase
              .from('subcategories')
              .select('id, name, subcategory_code')
              .or('name.ilike.%kustom%signature%,name.ilike.%kustom%sigunature%')
              .limit(1)
              .maybeSingle())
          }
          
          if (!subcategory) throw new Error(`Subcategory is not present in the database: ${approvedSubcategoryName}`)
          subcategoryId = subcategory.id
          subcategoryName = subcategory.name
          subcategoryCodeValue = getSubcategoryCode(approvedSubcategoryName, subcategory.subcategory_code)
        }

        let customId = toText(getColumn(row, 'SKU / Custom ID')) || null
        if (customId?.toUpperCase() === 'AUTO') {
          customId = await generateSku(subcategoryCodeValue, subcategoryId)
        }
        const sku = toText(getColumn(row, 'SKU')) || customId
        const productIdValue = toText(getColumn(row, 'Product ID'))
        const displayProductId = productIdValue.toUpperCase() === 'AUTO'
          ? generateProductId(category, customId || sku)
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
          custom_id: customId,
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
