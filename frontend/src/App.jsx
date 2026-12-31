import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { Toaster } from 'react-hot-toast'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ErrorBoundary from './components/ErrorBoundary'
import AnimatedRoutes from './components/AnimatedRoutes'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
import { useAuthStore } from './store/authStore'
import { useCartStore } from './store/cartStore'
import { useWishlistStore } from './store/wishlistStore'
import { LanguageProvider } from './context/LanguageContext'

// Admin pages (loaded separately — no Navbar/Footer)
const AdminProductsPage  = lazy(() => import('./pages/admin/AdminProductsPage'))
const AdminOrdersPage    = lazy(() => import('./pages/admin/AdminOrdersPage'))
const AdminPaymentFailuresPage = lazy(() => import('./pages/admin/AdminPaymentFailuresPage'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'))
const AdminCustomersPage  = lazy(() => import('./pages/admin/AdminCustomersPage'))
const AdminWholesalePage  = lazy(() => import('./pages/admin/AdminWholesalePage'))
const AdminKustomKulturePage = lazy(() => import('./pages/admin/AdminKustomKulturePage'))
const AdminPromoCodesPage = lazy(() => import('./pages/admin/AdminPromoCodesPage'))
const AdminTestimonialsPage = lazy(() => import('./pages/admin/AdminTestimonialsPage'))
const AdminPageContentEditor = lazy(() => import('./pages/admin/AdminPageContentEditor'))
const AdminFAQPage = lazy(() => import('./pages/admin/AdminFAQPage'))
const AdminFooterLinksPage = lazy(() => import('./pages/admin/AdminFooterLinksPage'))
const AdminERPPage = lazy(() => import('./pages/admin/AdminERPPage'))
const AdminPOSPage = lazy(() => import('./pages/admin/AdminPOSPage'))
const AdminTransactionsPage = lazy(() => import('./pages/admin/AdminTransactionsPage'))
const AdminBundlesPage = lazy(() => import('./pages/admin/AdminBundlesPage'))
const AdminEWayBillPage = lazy(() => import('./pages/admin/AdminEWayBillPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))
const AdminCategoryShowcasePage = lazy(() => import('./pages/admin/AdminCategoryShowcasePage'))
const AdminSubcategoriesPage = lazy(() => import('./pages/admin/AdminSubcategoriesPage'))
const AdminSubcategoryBannersPage = lazy(() => import('./pages/admin/AdminSubcategoryBannersPage'))
const AdminCategoryBannersPage = lazy(() => import('./pages/admin/AdminCategoryBannersPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminEmailsPage = lazy(() => import('./pages/admin/AdminEmailsPage'))
const AdminBannersPage = lazy(() => import('./pages/admin/AdminBannersPage'))

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFFFFF' }}>
    <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
      style={{ borderColor: '#CA2A31', borderTopColor: 'transparent' }} />
  </div>
)

const AdminLoader = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111111' }}>
    <div className="w-8 h-8 rounded-full border-4 border-[#CA2A31] border-t-transparent animate-spin" />
  </div>
)

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Don't scroll-to-top on admin pages
    if (!pathname.startsWith('/admin')) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
    }
  }, [pathname])
  return null
}

export default function App() {
  const { initialize, user } = useAuthStore()
  const { loadCart } = useCartStore()
  const { loadWishlist } = useWishlistStore()

  useEffect(() => { initialize() }, [])

  useEffect(() => {
    if (user) {
      loadCart(user.id)
      loadWishlist(user.id)
    } else {
      loadCart(null)
    }
  }, [user])

  const toastOptions = {
    duration: 3000,
    style: {
      background: '#FFFFFF',
      color: '#000000',
      border: '1px solid rgba(0,0,0,0.1)',
      boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
      borderRadius: '10px',
      fontSize: '14px',
      fontWeight: '500',
      padding: '12px 18px',
      maxWidth: '400px',
      fontFamily: 'Inter, sans-serif',
    },
    success: {
      style: {
        background: '#FFFFFF',
        color: '#16A34A',
        border: '1px solid rgba(22,163,74,0.2)',
      },
      iconTheme: { primary: '#16A34A', secondary: '#FFFFFF' },
    },
    error: {
      style: {
        background: '#FFFFFF',
        color: '#DC2626',
        border: '1px solid rgba(220,38,38,0.2)',
      },
      iconTheme: { primary: '#DC2626', secondary: '#FFFFFF' },
    },
  }

  return (
    <LanguageProvider>
      <HelmetProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* ── ADMIN ROUTES — full-screen, no Navbar/Footer ── */}
            <Route path="/admin" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminProductsPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/products" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminProductsPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/orders" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminOrdersPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/payment-failures" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminPaymentFailuresPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/categories" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminCategoriesPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/customers" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminCustomersPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/user-management" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminUsersPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/emails" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminEmailsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/wholesale" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminWholesalePage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/kustom-kulture" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminKustomKulturePage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/promo-codes" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminPromoCodesPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/testimonials" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminTestimonialsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/page-content" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminPageContentEditor />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/faqs" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminFAQPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/footer-links" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminFooterLinksPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/erp" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminERPPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/pos" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminPOSPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/transactions" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminTransactionsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/bundles" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminBundlesPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/eway-bill" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminEWayBillPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/settings" element={
              <ErrorBoundary>
                <Suspense fallback={<AdminLoader />}>
                  <AdminSettingsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/admin/category-showcase" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminCategoryShowcasePage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/subcategories" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminSubcategoriesPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/subcategory-banners" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminSubcategoryBannersPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/category-banners" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminCategoryBannersPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />
            <Route path="/admin/page-banners" element={
              <ProtectedAdminRoute>
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoader />}>
                    <AdminBannersPage />
                  </Suspense>
                </ErrorBoundary>
              </ProtectedAdminRoute>
            } />

            {/* ── STOREFRONT ROUTES — Navbar + Footer ── */}
            <Route path="/*" element={
              <div className="min-h-screen flex flex-col" style={{ background: '#FFFFFF' }}>
                <Navbar />
                <main className="flex-1">
                  <AnimatedRoutes />
                </main>
                <Footer />
              </div>
            } />
          </Routes>

          {/* Keep notifications below the fixed/sticky storefront navbar. */}
          <Toaster
            position="top-center"
            containerStyle={{ top: 88 }}
            toastOptions={toastOptions}
          />
        </BrowserRouter>
      </HelmetProvider>
    </LanguageProvider>
  )
}
