import { supabase } from '../lib/supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

/**
 * ============================================================================
 * SUPABASE STORAGE SERVICE
 * ============================================================================
 * 
 * This service handles all media uploads to Supabase Storage through the backend API.
 * 
 * MIGRATION COMPLETE: All uploads now go to Supabase Storage buckets:
 * - product-images: Products, categories, subcategories, bundles
 * - banner-images: All banner types (page, category, subcategory)
 * - images: Blog, Kustom Kulture, and other content
 * 
 * IMPORTANT: 
 * - All uploads are authenticated (admin-only via backend)
 * - FTP is NO LONGER USED for new uploads
 * - Legacy function names (uploadToHostinger) are maintained for compatibility
 * - All uploads use UUID-based paths for stability
 * 
 * ============================================================================
 */

/**
 * Upload a file to Supabase Storage through the backend API
 * All uploads are now handled by Supabase Storage (no FTP)
 * @param {File} file - The file to upload
 * @param {string} folder - Upload context (products, categories, subcategories, banners, kulture, etc.)
 * @param {Object} options - Additional options (productId, categoryId, subcategoryId, bundleId, etc.)
 * @returns {Promise<string>} Public URL of the uploaded file
 */
export async function uploadToSupabaseStorage(file, folder = 'products', options = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Not authenticated')

  const formData = new FormData()
  formData.append('file', file)
  
  // Detect if file is video or image
  const isVideo = file.type.startsWith('video/')
  const mediaType = isVideo ? 'video' : 'images'
  
  // For product uploads, use product media endpoint with UUID-based paths
  if (folder === 'products' && options.productId) {
    formData.append('productId', options.productId)
    formData.append('mediaType', mediaType)
    
    const response = await fetch(`${API_BASE}/product-media/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: formData,
    })

    const result = await response.json()
    if (!response.ok) throw new Error(result.message || result.error || 'Upload failed')
    return result.url
  }
  
  // For other folders (categories, banners, kulture, etc.), use generic upload endpoint
  formData.append('folder', folder)
  if (options.categoryId) formData.append('categoryId', options.categoryId)
  if (options.subcategoryId) formData.append('subcategoryId', options.subcategoryId)
  if (options.bundleId) formData.append('bundleId', options.bundleId)
  if (options.contentType) formData.append('contentType', options.contentType)
  if (options.pageIdentifier) formData.append('pageIdentifier', options.pageIdentifier)

  const response = await fetch(`${API_BASE}/ftp/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: formData,
  })

  const result = await response.json()
  if (!response.ok) throw new Error(result.message || result.error || 'Upload failed')

  return result.url
}

/**
 * Delete a file from Supabase Storage through the backend API
 * @param {string} url - Public URL of the file to delete
 */
export async function deleteFromSupabaseStorage(url) {
  if (!url) return

  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return

  try {
    await fetch(`${API_BASE}/ftp/delete`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    })
  } catch (err) {
    console.error('Delete failed:', err)
  }
}

/**
 * ============================================================================
 * LEGACY FUNCTION NAMES (For backwards compatibility)
 * ============================================================================
 * These function names reference the old FTP system but now use Supabase Storage.
 * Maintained to avoid breaking existing code in admin pages.
 * 
 * All admin pages that use uploadToHostinger() now upload to Supabase Storage.
 * ============================================================================
 */
export const uploadToHostinger = uploadToSupabaseStorage
export const deleteFromHostinger = deleteFromSupabaseStorage
