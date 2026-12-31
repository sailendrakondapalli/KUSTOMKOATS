import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Package, Tag, ShoppingBag, Users,
  Store, Menu, X, ChevronRight, Handshake,
  BarChart2, Ticket, MessageSquare, BookOpen, HelpCircle, Link2, Receipt, CreditCard, ArrowLeftRight, Box, FileText as EWayBillIcon, Settings, AlertCircle, Shield, Mail
} from 'lucide-react'

const NAV_ITEMS = [
  { path: '/admin',            label: 'Dashboard',   icon: BarChart2,    exact: true },
  { path: '/admin/products',   label: 'Products',    icon: Box },
  { path: '/admin/bundles',    label: 'Bundles',     icon: Package },
  { path: '/admin/categories', label: 'Categories',  icon: Tag },
  { path: '/admin/category-banners', label: 'Cat. Banners', icon: Tag },
  { path: '/admin/subcategories', label: 'Subcategories', icon: Tag },
  { path: '/admin/subcategory-banners', label: 'Sub. Banners', icon: Tag },
  { path: '/admin/page-banners', label: 'Page Banners', icon: Tag },
  { path: '/admin/category-showcase', label: 'Category Showcase', icon: Tag },
  { path: '/admin/orders',     label: 'Orders',      icon: ShoppingBag },
  { path: '/admin/payment-failures', label: 'Payment Failures', icon: AlertCircle },
  { path: '/admin/transactions', label: 'All Transactions', icon: ArrowLeftRight },
  { path: '/admin/eway-bill',  label: 'E-Way Bill',  icon: EWayBillIcon },
  { path: '/admin/customers',  label: 'Customers',   icon: Users },
  { path: '/admin/user-management', label: 'User Management', icon: Shield },
  { path: '/admin/emails',     label: 'Email Management', icon: Mail },
  { path: '/admin/promo-codes', label: 'Promo Codes', icon: Ticket },
  { path: '/admin/testimonials', label: 'Testimonials', icon: MessageSquare },
  { path: '/admin/wholesale',  label: 'Wholesale',   icon: Handshake },
  { path: '/admin/kustom-kulture', label: 'Kustom Kulture Page', icon: BookOpen },
  { path: '/admin/page-content', label: 'Page Content', icon: BookOpen },
  { path: '/admin/faqs',       label: 'FAQs',        icon: HelpCircle },
  { path: '/admin/footer-links', label: 'Footer Content', icon: Link2 },
  { path: '/admin/pos',        label: 'Point of Sale', icon: CreditCard },
  { path: '/admin/erp',        label: 'ERP System',  icon: Receipt },
  { path: '/admin/settings',   label: 'Settings',    icon: Settings },
]

export default function KKAdminLayout({ children }) {
  const { pathname } = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarOpen(false)
      else setSidebarOpen(true)
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const body = document.body
    const previousRootOverflow = root.style.overflow
    const previousBodyOverflow = body.style.overflow
    root.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    window.scrollTo(0, 0)
    return () => {
      root.style.overflow = previousRootOverflow
      body.style.overflow = previousBodyOverflow
    }
  }, [])

  const currentLabel = NAV_ITEMS.find(n =>
    n.exact ? pathname === n.path : pathname === n.path || pathname.startsWith(n.path + '/')
  )?.label || 'Admin'

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', width: '100%', height: '100vh', minHeight: '100dvh', overflow: 'hidden', background: '#F5F5F5' }}>
      {/* Sidebar */}
      {sidebarOpen && (
        <aside style={{
          width: 240,
          flexShrink: 0,
          background: '#111111',
          borderRight: '1px solid #222222',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          zIndex: 50,
        }}>
          {/* Logo */}
          <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #222222' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 6,
                background: '#CA2A31',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '1rem', fontFamily: "'Rajdhani', sans-serif" }}>K</span>
              </div>
              <div>
                <div style={{ color: '#FFFFFF', fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '1rem', letterSpacing: '0.08em' }}>
                  KUSTOM KOATS
                </div>
                <div style={{ color: '#666666', fontSize: '0.625rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
                  Admin Panel
                </div>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {NAV_ITEMS.map(({ path, label, icon: Icon, exact }) => {
              const active = exact ? pathname === path : pathname === path || pathname.startsWith(path + '/')
              return (
                <Link
                  key={path}
                  to={path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 6,
                    textDecoration: 'none',
                    background: active ? 'rgba(255,0,0,0.12)' : 'transparent',
                    borderLeft: `2px solid ${active ? '#CA2A31' : 'transparent'}`,
                    color: active ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
                >
                  <Icon size={16} style={{ color: active ? '#CA2A31' : 'currentColor', flexShrink: 0 }} />
                  <span style={{ fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: active ? 600 : 400, flex: 1 }}>
                    {label}
                  </span>
                  {active && <ChevronRight size={12} style={{ color: '#CA2A31' }} />}
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          <div style={{ padding: '12px 8px', borderTop: '1px solid #222222' }}>
            <Link
              to="/"
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 6, textDecoration: 'none',
                color: 'rgba(255,255,255,0.4)', fontSize: '0.8125rem',
                fontFamily: "'Inter', sans-serif", transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.4)'; e.currentTarget.style.background = 'transparent' }}
            >
              <Store size={16} /> View Website
            </Link>
          </div>
        </aside>
      )}

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <header style={{
          height: 56, flexShrink: 0,
          background: '#FFFFFF',
          borderBottom: '1px solid #E5E5E5',
          display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px',
        }}>
          <button
            onClick={() => setSidebarOpen(o => !o)}
            style={{ color: '#666666', background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 4 }}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span style={{ color: '#000000', fontWeight: 600, fontSize: '0.9375rem', fontFamily: "'Inter', sans-serif" }}>
            {currentLabel}
          </span>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, minWidth: 0, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '24px', background: '#F5F5F5' }}>
          {children}
        </main>
      </div>
    </div>
  )
}
