import 'dotenv/config'
import { supabase } from './config/supabase.js'

async function checkSamProduct() {
  console.log('🔍 Checking sam product variants...\n')
  
  // Find the product named "sam"
  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .ilike('name', '%sam%')
  
  if (error) {
    console.error('❌ Error fetching product:', error.message)
    return
  }
  
  if (!products || products.length === 0) {
    console.log('❌ No product found with name containing "sam"')
    return
  }
  
  console.log(`✅ Found ${products.length} product(s):\n`)
  
  products.forEach((product, idx) => {
    console.log(`\n📦 Product #${idx + 1}:`)
    console.log(`   ID: ${product.id}`)
    console.log(`   Name: ${product.name}`)
    console.log(`   Base Price: ₹${product.price}`)
    console.log(`   Wholesale Price: ₹${product.wholesale_price || 'Not set'}`)
    console.log(`   Dealer Price: ₹${product.dealer_price || 'Not set'}`)
    console.log(`   Has Variants: ${product.has_variants}`)
    
    if (product.base_price) {
      console.log(`\n   📊 Base Pricing:`)
      console.log(`   ${JSON.stringify(product.base_price, null, 2)}`)
    }
    
    if (product.discount_rules) {
      console.log(`\n   💰 Discount Rules:`)
      console.log(`   ${JSON.stringify(product.discount_rules, null, 2)}`)
    }
    
    if (product.variants && product.variants.length > 0) {
      console.log(`\n   📋 Variants (${product.variants.length}):`)
      product.variants.forEach((variant, vIdx) => {
        console.log(`\n   Variant #${vIdx + 1}:`)
        console.log(`     Name: ${variant.name}`)
        console.log(`     Sale Price: ₹${variant.price}`)
        console.log(`     Original Price: ₹${variant.original_price || 'Not set'}`)
        console.log(`     Wholesale Price: ₹${variant.wholesale_price || 'Not set'}`)
        console.log(`     Dealer Price: ₹${variant.dealer_price || 'Not set'}`)
      })
    } else {
      console.log(`\n   ⚠️  No variants found`)
    }
  })
}

checkSamProduct()
  .then(() => {
    console.log('\n✅ Check complete')
    process.exit(0)
  })
  .catch(err => {
    console.error('❌ Error:', err.message)
    process.exit(1)
  })
