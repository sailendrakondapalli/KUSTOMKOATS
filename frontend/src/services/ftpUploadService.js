import { supabase } from '../lib/supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

/**
 * Upload a file to Hostinger via FTP through the backend API
 * Uses hierarchical storage with human-readable category/subcategory names
 * @param {File} file - The file to upload
 * @param {string} folder - Subfolder (products, categories, subcategories, banners)
 * @param {Object} options - Additional options (productId required for hierarchical storage)
 * @returns {Promise<string>} Public URL of the uploaded file
 */
export async function uploadToHostinger(file, folder = 'products', options = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Not authenticated')

  const formData = new FormData()
  formData.append('file', file)
  
  // For product uploads, use hierarchical storage with names
  // Path will be: kustom_koats/{categoryName}/{subcategoryName}/{sku}/
  if (folder === 'products' && options.productId) {
    formData.append('productId', options.productId)
    formData.append('mediaType', 'images') // or 'video' based on file type
    
    const response = await fetch(`${API_BASE}/product-media/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: formData,
    })

    const result = await response.json()
    if (!response.ok) throw new Error(result.message || 'Upload failed')
    return result.url
  }
  
  // For other folders (categories, banners, etc.), use simple upload
  formData.append('folder', folder)
  if (options.categoryId) formData.append('categoryId', options.categoryId)
  if (options.subcategoryId) formData.append('subcategoryId', options.subcategoryId)
  if (options.sku) formData.append('sku', options.sku)
  if (options.productId) formData.append('productId', options.productId)

  const response = await fetch(`${API_BASE}/ftp/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: formData,
  })

  const result = await response.json()
  if (!response.ok) throw new Error(result.message || 'Upload failed')

  return result.url
}

/**
 * Delete a file from Hostinger via FTP through the backend API
 * @param {string} url - Public URL of the file to delete
 */
export async function deleteFromHostinger(url) {
  if (!url || !url.includes('kustomkoats.in/uploads')) return

  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return

  await fetch(`${API_BASE}/ftp/delete`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url }),
  })
}
