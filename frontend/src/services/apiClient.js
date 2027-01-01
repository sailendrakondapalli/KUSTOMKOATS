// API client for backend communication
// This replaces direct Supabase calls from the frontend

import { supabase } from '../lib/supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Get auth token from Supabase session
const getAuthToken = async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  } catch {
    return null;
  }
};

// Generic API call function
async function apiCall(endpoint, options = {}) {
  const token = await getAuthToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

// Products API
export const productsAPI = {
  getAll: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/products${queryString ? `?${queryString}` : ''}`);
  },
  
  getById: (id) => apiCall(`/products/${id}`),
  
  create: (productData) => apiCall('/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  }),
  
  update: (id, updates) => apiCall(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  
  delete: (id) => apiCall(`/products/${id}`, {
    method: 'DELETE',
  }),

  // Get product bundles
  getBundles: (productId) => apiCall(`/products/${productId}/bundles`),
  
  // Update product bundles (admin)
  updateBundles: (productId, bundle_ids) => apiCall(`/products/${productId}/bundles`, {
    method: 'PUT',
    body: JSON.stringify({ bundle_ids }),
  }),

  // Bulk operations
  downloadTemplate: async () => {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/products-bulk/template`, {
      method: 'GET',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to download template');
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-upload-template.xlsx';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  uploadExcel: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/products-bulk/upload`, {
      method: 'POST',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: formData,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to upload Excel file');
    }
    
    return data;
  },
};

// Cart API
export const cartAPI = {
  get: () => apiCall('/cart'),
  
  add: (product_id, quantity = 1) => apiCall('/cart', {
    method: 'POST',
    body: JSON.stringify({ product_id, quantity }),
  }),
  
  update: (id, quantity) => apiCall(`/cart/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity }),
  }),
  
  remove: (id) => apiCall(`/cart/${id}`, {
    method: 'DELETE',
  }),
  
  clear: () => apiCall('/cart', {
    method: 'DELETE',
  }),
};

// Profile API
export const profileAPI = {
  get: () => apiCall('/profile'),
  
  update: (updates) => apiCall('/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  
  getAddresses: () => apiCall('/profile/addresses'),
  
  addAddress: (addressData) => apiCall('/profile/addresses', {
    method: 'POST',
    body: JSON.stringify(addressData),
  }),
  
  updateAddress: (id, updates) => apiCall(`/profile/addresses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  
  deleteAddress: (id) => apiCall(`/profile/addresses/${id}`, {
    method: 'DELETE',
  }),
};

// Auth API
export const authAPI = {
  login: (email, password) => apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  
  signup: (email, password, metadata = {}) => apiCall('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, metadata }),
  }),
  
  logout: () => apiCall('/auth/logout', {
    method: 'POST',
  }),
  
  resetPassword: (email) => apiCall('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),
  
  updatePassword: (newPassword) => apiCall('/auth/update-password', {
    method: 'PUT',
    body: JSON.stringify({ password: newPassword }),
  }),
};

// Orders API
export const ordersAPI = {
  create: (orderData) => apiCall('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  }),
  
  get: (id) => apiCall(`/orders/${id}`),
  
  getAll: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/orders${queryString ? `?${queryString}` : ''}`);
  },
  
  getMyOrders: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/orders/my-orders${queryString ? `?${queryString}` : ''}`);
  },
  
  update: (id, updates) => apiCall(`/orders/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
};

// Wholesale API
export const wholesaleAPI = {
  submit: (applicationData) => apiCall('/wholesale/apply', {
    method: 'POST',
    body: JSON.stringify(applicationData),
  }),

  getMyAccess: () => apiCall('/wholesale/me'),

  getApplications: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/wholesale/applications${queryString ? `?${queryString}` : ''}`);
  },

  updateApplication: (id, updates) => apiCall(`/wholesale/applications/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }),
  
  getAll: () => apiCall('/wholesale'),
  
  get: (id) => apiCall(`/wholesale/${id}`),
  
  update: (id, updates) => apiCall(`/wholesale/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
};

// Promo API
export const promoAPI = {
  validate: (code, cart_total = 0, user_id = null) => apiCall('/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, cart_total, user_id }),
  }),
  
  getAll: () => apiCall('/promo'),
  
  apply: (code, orderTotal) => apiCall('/promo/apply', {
    method: 'POST',
    body: JSON.stringify({ code, orderTotal }),
  }),
};

// Storage/Upload API
export const storageAPI = {
  upload: async (file, bucket = 'product-images', productId = null) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', bucket);
    if (productId) formData.append('productId', productId);
    
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/storage/upload`, {
      method: 'POST',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: formData,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || data.message || 'Upload failed');
    }
    
    return data;
  },
  
  getPublicUrl: (bucket, path) => 
    apiCall(`/storage/public-url`, {
      method: 'POST',
      body: JSON.stringify({ bucket, path }),
    }),
  
  delete: (bucket, paths) =>
    apiCall('/storage', {
      method: 'DELETE',
      body: JSON.stringify({ bucket, paths }),
    }),
};

// Content API
export const contentAPI = {
  // Testimonials
  getTestimonials: (limit) => apiCall(`/content/testimonials${limit ? `?limit=${limit}` : ''}`),
  createTestimonial: (data) => apiCall('/content/testimonials', { method: 'POST', body: JSON.stringify(data) }),
  updateTestimonial: (id, data) => apiCall(`/content/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTestimonial: (id) => apiCall(`/content/testimonials/${id}`, { method: 'DELETE' }),
  
  // FAQs
  getFAQs: () => apiCall('/content/faqs'),
  createFAQ: (data) => apiCall('/content/faqs', { method: 'POST', body: JSON.stringify(data) }),
  updateFAQ: (id, data) => apiCall(`/content/faqs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFAQ: (id) => apiCall(`/content/faqs/${id}`, { method: 'DELETE' }),
  
  // Footer Links
  getFooterLinks: () => apiCall('/content/footer-links', { cache: 'no-store' }),
  createFooterLink: (data) => apiCall('/content/footer-links', { method: 'POST', body: JSON.stringify(data) }),
  updateFooterLink: (id, data) => apiCall(`/content/footer-links/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFooterLink: (id) => apiCall(`/content/footer-links/${id}`, { method: 'DELETE' }),
  
  // Policy Pages
  getPolicyPage: (slug) => apiCall(`/content/policy/${slug}`),
  getAllPolicyPages: () => apiCall('/content/policy'),
  updatePolicyPage: (slug, data) => apiCall(`/content/policy/${slug}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  getKustomKulturePage: () => apiCall('/content/kustom-kulture-page'),
  updateKustomKulturePage: (data) => apiCall('/content/kustom-kulture-page', { method: 'PUT', body: JSON.stringify(data) }),
  
  // Categories
  getCategories: () => apiCall('/content/categories'),
  createCategory: (data) => apiCall('/content/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => apiCall(`/content/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (name) => apiCall(`/content/categories/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  
  // Settings
  getSetting: (key) => apiCall(`/content/settings/${key}`, { cache: 'no-store' }),
  updateSetting: (key, value) => apiCall(`/content/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) }),
};

// Wishlist API
export const wishlistAPI = {
  get: () => apiCall('/wishlist'),
  
  add: (product_id) => apiCall('/wishlist', {
    method: 'POST',
    body: JSON.stringify({ product_id }),
  }),
  
  remove: (id) => apiCall(`/wishlist/${id}`, {
    method: 'DELETE',
  }),
  
  removeByProductId: (product_id) => apiCall(`/wishlist/product/${product_id}`, {
    method: 'DELETE',
  }),
};

// Bundles API
export const bundlesAPI = {
  getAll: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/bundles${queryString ? `?${queryString}` : ''}`);
  },
  
  getById: (id) => apiCall(`/bundles/${id}`),
  
  create: (bundleData) => apiCall('/bundles', {
    method: 'POST',
    body: JSON.stringify(bundleData),
  }),
  
  update: (id, updates) => apiCall(`/bundles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  
  delete: (id) => apiCall(`/bundles/${id}`, {
    method: 'DELETE',
  }),
};

// Reviews API
export const reviewsAPI = {
  getAll: (productId) => apiCall(`/reviews${productId ? `?product_id=${productId}` : ''}`),
  
  create: (reviewData) => apiCall('/reviews', {
    method: 'POST',
    body: JSON.stringify(reviewData),
  }),
  
  update: (id, updates) => apiCall(`/reviews/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  
  delete: (id) => apiCall(`/reviews/${id}`, {
    method: 'DELETE',
  }),
};

// Contact/Enquiry API
export const contactAPI = {
  submit: (contactData) => apiCall('/content/contact', {
    method: 'POST',
    body: JSON.stringify(contactData),
  }),
};

export const enquiryAPI = {
  submit: (enquiryData) => apiCall('/content/enquiry', {
    method: 'POST',
    body: JSON.stringify(enquiryData),
  }),
};

// Events/Gallery/Packages API (Note: Backend endpoints may need implementation)
export const eventsAPI = {
  getAll: () => apiCall('/content/events'),
};

export const galleryAPI = {
  getAll: () => apiCall('/content/gallery'),
};

export const packagesAPI = {
  getAll: () => apiCall('/content/packages'),
};

// ── Categories API (full CRUD + banners)
export const categoriesAPI = {
  getAll: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiCall(`/categories${q ? `?${q}` : ''}`);
  },
  getBySlug: (slug) => apiCall(`/categories/${slug}`),
  create: (data) => apiCall('/categories', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiCall(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiCall(`/categories/${id}`, { method: 'DELETE' }),

  // Banners
  getBanners: (categoryId) => apiCall(`/categories/${categoryId}/banners`),
  createBanner: (categoryId, data) =>
    apiCall(`/categories/${categoryId}/banners`, { method: 'POST', body: JSON.stringify(data) }),
  updateBanner: (categoryId, bannerId, data) =>
    apiCall(`/categories/${categoryId}/banners/${bannerId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBanner: (categoryId, bannerId) =>
    apiCall(`/categories/${categoryId}/banners/${bannerId}`, { method: 'DELETE' }),
};

// ── Subcategories API (full CRUD + banners)
export const subcategoriesAPI = {
  getAll: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiCall(`/subcategories${q ? `?${q}` : ''}`);
  },
  getBySlug: (slug) => apiCall(`/subcategories/${slug}`),
  create: (data) => apiCall('/subcategories', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiCall(`/subcategories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiCall(`/subcategories/${id}`, { method: 'DELETE' }),

  // Banners
  getBanners: (subcategoryId) => apiCall(`/subcategories/${subcategoryId}/banners`),
  createBanner: (subcategoryId, data) =>
    apiCall(`/subcategories/${subcategoryId}/banners`, { method: 'POST', body: JSON.stringify(data) }),
  updateBanner: (subcategoryId, bannerId, data) =>
    apiCall(`/subcategories/${subcategoryId}/banners/${bannerId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBanner: (subcategoryId, bannerId) =>
    apiCall(`/subcategories/${subcategoryId}/banners/${bannerId}`, { method: 'DELETE' }),
};

// Payment API
export const paymentAPI = {
  verifyRazorpay: (paymentData) => apiCall('/payment/verify-razorpay', {
    method: 'POST',
    body: JSON.stringify(paymentData),
  }),
  
  createRazorpayOrder: (orderData) => apiCall('/payment/create-razorpay-order', {
    method: 'POST',
    body: JSON.stringify(orderData),
  }),
};

// Export default client
export default {
  products: productsAPI,
  cart: cartAPI,
  profile: profileAPI,
  auth: authAPI,
  orders: ordersAPI,
  wholesale: wholesaleAPI,
  promo: promoAPI,
  storage: storageAPI,
  content: contentAPI,
  wishlist: wishlistAPI,
  bundles: bundlesAPI,
  reviews: reviewsAPI,
  contact: contactAPI,
  enquiry: enquiryAPI,
  events: eventsAPI,
  gallery: galleryAPI,
  packages: packagesAPI,
  categories: categoriesAPI,
  subcategories: subcategoriesAPI,
  payment: paymentAPI,
};
