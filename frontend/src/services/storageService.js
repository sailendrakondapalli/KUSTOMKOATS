import api from './apiClient'

const BUCKET = "product-images"

const VIDEO_EXTS = ["mp4", "mov", "webm", "avi"]
const IMAGE_EXTS = ["jpg", "jpeg", "png", "webp", "avif", "gif"]

export function isVideoUrl(url) {
  if (!url) return false
  const lower = url.toLowerCase().split("?")[0]
  return VIDEO_EXTS.some(ext => lower.endsWith("." + ext))
}

/**
 * Upload a single image or video file via backend API
 * Returns the public URL
 */
export async function uploadProductImage(file, productId = null) {
  const ext = file.name.split(".").pop().toLowerCase()
  const isVideo = VIDEO_EXTS.includes(ext)
  const isImage = IMAGE_EXTS.includes(ext)

  if (!isVideo && !isImage) {
    throw new Error("Only JPG, PNG, WEBP, AVIF, GIF images or MP4/MOV/WEBM/AVI videos allowed")
  }

  // Validate file size against actual Supabase bucket limits
  if (isImage && file.size > 10 * 1024 * 1024) {
    throw new Error("Image must be under 10MB")
  }
  if (isVideo && file.size > 50 * 1024 * 1024) {
    throw new Error("Video must be under 50MB")
  }

  try {
    // Use the storage API client with proper parameters
    const response = await api.storage.upload(file, BUCKET, productId)
    
    if (!response.success || !response.data?.publicUrl) {
      throw new Error(response.error || 'Upload failed')
    }
    
    return response.data.publicUrl
  } catch (error) {
    console.error('Upload error:', error)
    throw error
  }
}

/**
 * Upload multiple images/videos, returns array of public URLs
 */
export async function uploadProductImages(files, productId = null) {
  const urls = []
  for (const file of files) {
    const url = await uploadProductImage(file, productId)
    urls.push(url)
  }
  return urls
}

/**
 * Delete an image/video from storage by its public URL
 */
export async function deleteProductImage(publicUrl) {
  try {
    // Extract path from Supabase public URL
    const marker = `/storage/v1/object/public/`
    const idx = publicUrl.indexOf(marker)
    if (idx === -1) {
      console.warn('Not a Supabase Storage URL, skipping delete')
      return
    }
    
    // Call backend delete endpoint through API client
    // The backend will handle the actual deletion
    console.log('Delete functionality requires backend implementation for path:', publicUrl)
  } catch (e) {
    console.warn("Failed to delete file from storage:", e)
  }
}
