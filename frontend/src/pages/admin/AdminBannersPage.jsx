import { useState, useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { Plus, Edit, Trash2, Upload, Eye, EyeOff, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import KKAdminLayout from '../../components/admin/KKAdminLayout'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

export default function AdminBannersPage() {
  const [banners, setBanners] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingBanner, setEditingBanner] = useState(null)
  const [uploading, setUploading] = useState(false)

  const [formData, setFormData] = useState({
    page_identifier: '',
    title: '',
    subtitle: '',
    image_url: '',
    link_url: '',
    link_text: '',
    display_order: 0,
    is_active: true
  })

  useEffect(() => {
    fetchBanners()
  }, [])

  const fetchBanners = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const response = await fetch(`${API_BASE}/page-banners`, {
        headers: {
          'Authorization': session?.access_token ? `Bearer ${session.access_token}` : ''
        }
      })
      const data = await response.json()
      if (data.success) {
        setBanners(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch banners:', error)
      toast.error('Failed to load banners')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file (JPG, PNG, GIF, WebP, or SVG)')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be 10 MB or smaller')
      return
    }

    setUploading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) throw new Error('Sign in as an admin before uploading')

      const uploadFormData = new FormData()
      uploadFormData.append('file', file)
      uploadFormData.append('folder', 'banners')

      const response = await fetch(`${API_BASE}/ftp/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` },
        body: uploadFormData
      })
      const data = await response.json()
      if (!response.ok || !data.success || !data.url) {
        throw new Error(data.message || data.error || 'Upload failed')
      }

      setFormData(prev => ({ ...prev, image_url: data.url }))
      toast.success('Image uploaded successfully!')
    } catch (error) {
      console.error('Upload error:', error)
      toast.error(error.message || 'Failed to upload image')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.page_identifier || !formData.image_url) {
      toast.error('Page identifier and image URL are required')
      return
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const url = editingBanner
        ? `${API_BASE}/page-banners/${editingBanner.id}`
        : `${API_BASE}/page-banners`
      
      const method = editingBanner ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': session?.access_token ? `Bearer ${session.access_token}` : ''
        },
        body: JSON.stringify(formData)
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast.success(editingBanner ? 'Banner updated!' : 'Banner created!')
        fetchBanners()
        closeModal()
      } else {
        throw new Error(data.message || 'Failed to save banner')
      }
    } catch (error) {
      console.error('Save error:', error)
      toast.error(error.message || 'Failed to save banner')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this banner?')) return
    
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const response = await fetch(`${API_BASE}/page-banners/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': session?.access_token ? `Bearer ${session.access_token}` : ''
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast.success('Banner deleted!')
        fetchBanners()
      } else {
        throw new Error(data.message)
      }
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('Failed to delete banner')
    }
  }

  const openModal = (banner = null) => {
    if (banner) {
      setEditingBanner(banner)
      setFormData({
        page_identifier: banner.page_identifier,
        title: banner.title || '',
        subtitle: banner.subtitle || '',
        image_url: banner.image_url,
        link_url: banner.link_url || '',
        link_text: banner.link_text || '',
        display_order: banner.display_order,
        is_active: banner.is_active
      })
    } else {
      setEditingBanner(null)
      setFormData({
        page_identifier: '',
        title: '',
        subtitle: '',
        image_url: '',
        link_url: '',
        link_text: '',
        display_order: 0,
        is_active: true
      })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingBanner(null)
  }

  const pageOptions = [
    { value: 'home', label: 'Home Page' },
    { value: 'about', label: 'About Page' },
    { value: 'contact', label: 'Contact Page' },
    { value: 'products', label: 'Products Page' },
    { value: 'shop', label: 'Shop Page' },
    { value: 'kulture', label: 'Kulture Page' },
    { value: 'wholesale-why-partner', label: 'Wholesale: Why Partner With Us' },
    { value: 'wholesale-application', label: 'Wholesale: Become a Wholesaler' },
    { value: 'category-xtreme-kolorz', label: 'Category: Xtreme Kolorz' },
    { value: 'category-xtreme-wrap', label: 'Category: Xtreme Wrap' },
    { value: 'category-accessories', label: 'Category: Accessories' }
  ]

  return (
    <KKAdminLayout>
    <>
      <Helmet>
        <title>Manage Banners - Admin</title>
      </Helmet>

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4 rounded-xl bg-white border border-gray-200 p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#CA2A31]">Storefront content</p>
            <h1 className="text-3xl font-bold text-gray-900 mt-1">Page Banners</h1>
            <p className="text-sm text-gray-500 mt-1">Upload and organize promotional banners by page.</p>
          </div>
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-[#CA2A31] text-white px-5 py-3 rounded-lg hover:bg-[#A01F25] shadow-sm transition-colors"
          >
            <Plus size={20} />
            Add Banner
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-[#CA2A31] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="grid gap-4">
            {banners.map(banner => (
              <div key={banner.id} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 shadow-sm">
                <img src={banner.image_url} alt={banner.title || 'Page banner'} className="w-full sm:w-56 h-40 object-cover rounded-lg bg-gray-100" />
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{banner.title || 'No Title'}</h3>
                      <p className="text-sm text-gray-600">{banner.subtitle}</p>
                      <p className="text-xs text-gray-500 mt-2">Page: <span className="font-medium text-gray-700">{banner.page_identifier}</span></p>
                      <p className="text-xs text-gray-500">Display order: {banner.display_order}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs ${banner.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                        {banner.is_active ? <Eye size={14} className="inline mr-1" /> : <EyeOff size={14} className="inline mr-1" />}
                        {banner.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <button onClick={() => openModal(banner)} className="p-2 text-blue-600 hover:bg-blue-50 rounded">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleDelete(banner.id)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-2xl font-bold">{editingBanner ? 'Edit Banner' : 'Add Banner'}</h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Page *</label>
                <select
                  value={formData.page_identifier}
                  onChange={(e) => setFormData({...formData, page_identifier: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  required
                >
                  <option value="">Select a page</option>
                  {pageOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Banner Image * </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                    onChange={(e) => handleImageUpload(e.target.files[0])}
                    className="w-full border border-dashed border-gray-300 rounded-lg px-3 py-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                    disabled={uploading}
                  />
                  <p className="mt-1 text-xs text-gray-500">JPG, PNG, GIF, WebP, or SVG · Maximum 10 MB</p>
                  {uploading && <p className="text-sm text-blue-600">Uploading...</p>}
                  {formData.image_url && (
                    <div>
                      <img src={formData.image_url} alt="Preview" className="w-full h-48 object-cover rounded" />
                      <input
                        type="text"
                        value={formData.image_url}
                        onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 mt-2"
                        placeholder="Or enter image URL"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({...formData, subtitle: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Link URL</label>
                <input
                  type="text"
                  value={formData.link_url}
                  onChange={(e) => setFormData({...formData, link_url: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="/products"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Link Text</label>
                <input
                  type="text"
                  value={formData.link_text}
                  onChange={(e) => setFormData({...formData, link_text: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Shop Now"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Display Order</label>
                <input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({...formData, display_order: parseInt(e.target.value)})}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Active</label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#5D3A1A] text-white py-2 rounded-lg hover:bg-[#7A4E28]"
                >
                  {editingBanner ? 'Update' : 'Create'} Banner
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
    </KKAdminLayout>
  )
}
