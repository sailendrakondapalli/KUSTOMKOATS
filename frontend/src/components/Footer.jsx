import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail, Phone, MapPin, Globe } from 'lucide-react'
import { cacheFooterContent, FOOTER_CONTENT_DEFAULTS, getCachedFooterContent } from '../config/footerContent'
import api from '../services/apiClient'
import { getSetting } from '../services/settingsService'

const FACEBOOK_COMMUNITY_URL = 'https://www.facebook.com/share/g/1FG2dbZosN/'

// Fallback links used if the footer_links table is empty or fails to load
const FALLBACK_PRODUCT_CATEGORIES = [
  { url: "/category/xtreme-kolorz", label: "Xtreme Kolorz" },
  { url: "/category/xtreme-wrap", label: "Xtreme Wrap" },
  { url: "/category/accessories", label: "Accessories" },
  { url: "/shop/wholesale", label: "Wholesale" }
]
const FALLBACK_QUICK_LINKS = [
  { url: "/contact", label: "Contact Us" },
  { url: "/faq", label: "FAQs" },
  { url: "/shop/wholesale", label: "Wholesale" },
  { url: "/shipping-policy", label: "Shipping Policy" },
  { url: "/privacy-choices", label: "Your Privacy Choices" }
]
const QUICK_LINK_LABELS = new Map([
  ["contactus", "Contact Us"],
  ["faqs", "FAQs"],
  ["wholesale", "Wholesale"],
  ["shippingpolicy", "Shipping Policy"],
  ["yourprivacychoices", "Your Privacy Choices"]
])

function normalizeQuickLinkLabel(label) {
  return String(label || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function isExternalUrl(url) {
  return /^https?:\/\//i.test(url)
}

// lucide-react (installed version) has no brand icons, so Facebook is a plain inline SVG
function FacebookIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22 12.06C22 6.505 17.523 2 12 2S2 6.505 2 12.06c0 5.02 3.657 9.184 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.507 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562v1.878h2.773l-.443 2.91h-2.33V22c4.78-.756 8.437-4.92 8.437-9.94Z"/>
    </svg>
  )
}

export default function Footer() {
  const { pathname } = useLocation()
  const [productCategories, setProductCategories] = useState(FALLBACK_PRODUCT_CATEGORIES)
  const [quickLinks, setQuickLinks] = useState(FALLBACK_QUICK_LINKS)
  const [footerContent, setFooterContent] = useState(() => getCachedFooterContent() || FOOTER_CONTENT_DEFAULTS)

  useEffect(() => {
    let active = true
    const loadFooterLinks = async () => {
      try {
        const response = await api.content.getFooterLinks()
        const data = Array.isArray(response.data) ? response.data : []
        if (!active) return
        setProductCategories(data.filter(l => l.section === 'product_categories'))
        const syncedQuickLinks = data
          .filter(l => l.section === 'quick_links' && l.is_active !== false)
          .map(l => {
            const labelKey = normalizeQuickLinkLabel(l.label)
            const canonicalLabel = QUICK_LINK_LABELS.get(labelKey)
            return canonicalLabel ? { ...l, label: canonicalLabel } : null
          })
          .filter(Boolean)
        setQuickLinks(syncedQuickLinks.length ? syncedQuickLinks : FALLBACK_QUICK_LINKS)
      } catch (err) {
        console.error('Failed to load footer links, using fallback:', err)
      }
    }
    const refreshFooterLinks = () => {
      if (!document.hidden) loadFooterLinks()
    }

    loadFooterLinks()
    window.addEventListener('focus', refreshFooterLinks)
    document.addEventListener('visibilitychange', refreshFooterLinks)
    return () => {
      active = false
      window.removeEventListener('focus', refreshFooterLinks)
      document.removeEventListener('visibilitychange', refreshFooterLinks)
    }
  }, [pathname])

  useEffect(() => {
    let active = true
    const loadFooterContent = async () => {
      const entries = await Promise.all(
        Object.keys(FOOTER_CONTENT_DEFAULTS).map(async key => [key, await getSetting(key)])
      )
      if (!active) return
      const saved = Object.fromEntries(entries)
      const updatedContent = Object.fromEntries(
        Object.entries(FOOTER_CONTENT_DEFAULTS).map(([key, fallback]) => [key, saved[key] ?? fallback])
      )
      setFooterContent(updatedContent)
      cacheFooterContent(updatedContent)
    }
    const refreshFooterContent = () => {
      if (!document.hidden) loadFooterContent()
    }
    loadFooterContent()
    window.addEventListener('footer-content-updated', refreshFooterContent)
    window.addEventListener('focus', refreshFooterContent)
    return () => {
      active = false
      window.removeEventListener('footer-content-updated', refreshFooterContent)
      window.removeEventListener('focus', refreshFooterContent)
    }
  }, [pathname])

  return (
    <footer style={{ background: "#FFFFFF", borderTop: "1px solid rgba(0, 0, 0, 0.1)" }} className="mt-20">
      <style>{`
        .footer-link {
          position: relative;
          display: inline-block;
          text-decoration: none;
          color: #333333;
          transition: color 0.3s;
        }
        .footer-link::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          width: 0;
          height: 2px;
          background: #CA2A31;
          transition: width 0.3s ease-out;
        }
        .footer-link:hover {
          color: #CA2A31;
        }
        .footer-link:hover::after {
          width: 100%;
        }
      `}</style>      <div className="w-full px-6 lg:px-12 xl:px-20 py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 lg:gap-16">

          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
              {footerContent.footer_brand_name}
            </h3>
            <p className="text-sm font-medium mb-4 tracking-wider uppercase" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_tagline}
            </p>
            <p className="text-sm leading-relaxed mb-6" style={{ color: "#333333", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_description}
            </p>
            
            {/* Contact Information */}
            <div className="space-y-3 text-sm" style={{ color: "#333333", fontFamily: "'Inter', sans-serif" }}>
              <div className="flex items-start gap-3">
                <MapPin size={15} style={{ color: "#CA2A31", marginTop: "2px" }} className="flex-shrink-0" /> 
                <div>
                  <p style={{ whiteSpace: 'pre-line' }}>{footerContent.company_address}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone size={15} style={{ color: "#CA2A31" }} /> 
                {footerContent.company_phone}
              </div>
              <div className="flex items-center gap-3">
                <Mail size={15} style={{ color: "#CA2A31" }} /> 
                {footerContent.company_email}
              </div>
              <div className="flex items-center gap-3">
                <Globe size={15} style={{ color: "#CA2A31" }} /> 
                <a href={footerContent.footer_website_url} target="_blank" rel="noopener noreferrer" className="footer-link">{footerContent.footer_website}</a>
              </div>
            </div>
          </div>

          {/* Product Categories */}
          <div>
            <h4 className="text-sm font-bold mb-4 tracking-wider uppercase" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>{footerContent.footer_product_categories_heading}</h4>
            <ul className="space-y-3">
              {productCategories.map((item, idx) => (
                <li key={item.id || idx}>
                  {isExternalUrl(item.url) ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="footer-link text-sm"
                      style={{ fontFamily: "'Inter', sans-serif" }}>
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.url} className="footer-link text-sm"
                      style={{ fontFamily: "'Inter', sans-serif" }}>
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold mb-4 tracking-wider uppercase" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>{footerContent.footer_quick_links_heading}</h4>
            <ul className="space-y-3">
              {quickLinks.map((item, idx) => (
                <li key={item.id || idx}>
                  {isExternalUrl(item.url) ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="footer-link text-sm"
                      style={{ fontFamily: "'Inter', sans-serif" }}>
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.url} className="footer-link text-sm"
                      style={{ fontFamily: "'Inter', sans-serif" }}>
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Join Kustom Kulture */}
          <div>
            <h4 className="text-sm font-bold mb-4 tracking-wider uppercase" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_community_heading}
            </h4>
            <p className="text-sm font-medium mb-3" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_community_tagline}
            </p>
            <p className="text-sm leading-relaxed mb-4" style={{ color: "#333333", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_community_description}
            </p>
            <p className="text-sm font-semibold mb-5" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              {footerContent.footer_community_motto}
            </p>
            <a
              href={footerContent.footer_community_url || FACEBOOK_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-sm uppercase tracking-wide transition-all duration-300 hover:scale-105"
              style={{ background: "#CA2A31", color: "#FFFFFF", fontFamily: "'Inter', sans-serif" }}
            >
              <FacebookIcon size={16} />
              {footerContent.footer_community_button_text}
            </a>
          </div>
        </div>

        <div style={{ height: "1px", background: "rgba(0,0,0,0.1)", margin: "40px 0" }} />

        {/* Payment Methods */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: "#999999", fontFamily: "'Inter', sans-serif" }}>
            {footerContent.footer_payment_label}
          </p>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            {/* Visa */}
            <div className="h-8 px-3 flex items-center justify-center rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <svg width="40" height="13" viewBox="0 0 40 13" fill="none">
                <path d="M15.2 0.8H12.8L11 10.4H13.4L15.2 0.8Z" fill="#1A1F71"/>
                <path d="M21.6 1C21.1 0.8 20.2 0.6 19.1 0.6C16.7 0.6 15 1.8 15 3.6C15 4.9 16.3 5.6 17.3 6C18.3 6.4 18.7 6.7 18.7 7.1C18.7 7.7 18 8 17.3 8C16.3 8 15.8 7.9 15 7.5L14.6 7.3L14.2 9.6C14.8 9.9 15.9 10.1 17 10.1C19.6 10.1 21.3 8.9 21.3 7C21.3 6 20.6 5.3 19.1 4.7C18.2 4.3 17.7 4 17.7 3.6C17.7 3.2 18.2 2.8 19.2 2.8C20 2.8 20.7 3 21.2 3.2L21.5 3.4L21.9 1.2C21.6 1.1 21.1 1 21.6 1Z" fill="#1A1F71"/>
                <path d="M28.5 0.8H26.7C26.1 0.8 25.7 1 25.4 1.6L21.6 10.4H24.2L24.7 9H27.9L28.2 10.4H30.5L28.5 0.8ZM25.4 7.2L26.6 3.9L27.3 7.2H25.4Z" fill="#1A1F71"/>
                <path d="M9.7 0.8L7.2 7.7L6.9 6.2C6.5 4.8 5.2 3.3 3.8 2.5L6 10.4H8.7L12.5 0.8H9.7Z" fill="#1A1F71"/>
                <path d="M5.5 0.8H1L1 1C4.2 1.8 6.6 3.9 7.5 6.7L6.6 1.7C6.5 1.1 6.1 0.9 5.5 0.8Z" fill="#F7981D"/>
              </svg>
            </div>
            {/* Mastercard */}
            <div className="h-8 px-3 flex items-center justify-center rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
                <circle cx="12" cy="10" r="8" fill="#EB001B"/>
                <circle cx="20" cy="10" r="8" fill="#F79E1B"/>
                <path d="M16 4.5C17.3 5.6 18.1 7.2 18.1 9C18.1 10.8 17.3 12.4 16 13.5C14.7 12.4 13.9 10.8 13.9 9C13.9 7.2 14.7 5.6 16 4.5Z" fill="#FF5F00"/>
              </svg>
            </div>
            {/* RuPay */}
            <div className="h-8 px-3 flex items-center justify-center rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <svg width="40" height="20" viewBox="0 0 40 20" fill="none">
                <path d="M8 5H12C14 5 15 6 15 8C15 10 14 11 12 11H10L9 15H7L8 5Z" fill="#097939"/>
                <path d="M16 5H18L17 15H15L16 5Z" fill="#097939"/>
                <path d="M19 10C19 7 21 5 24 5C27 5 29 7 29 10C29 13 27 15 24 15C21 15 19 13 19 10Z" fill="#097939"/>
              </svg>
            </div>
            {/* PhonePe */}
            <div role="img" aria-label="PhonePe" className="h-8 px-2 flex items-center gap-1.5 rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold" style={{ background: "#5F259F", color: "#FFFFFF" }}>P</span>
              <span className="text-xs font-bold" style={{ color: "#5F259F" }}>PhonePe</span>
            </div>
            {/* Google Pay */}
            <div role="img" aria-label="Google Pay" className="h-8 px-2 flex items-center gap-1 rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <span className="text-base font-bold" style={{ color: "#4285F4" }}>G</span>
              <span className="text-xs font-semibold" style={{ color: "#444444" }}>Google Pay</span>
            </div>
            {/* BHIM */}
            <div role="img" aria-label="BHIM" className="h-8 px-3 flex items-center justify-center rounded border transition-transform duration-300 hover:scale-110 cursor-pointer" style={{ background: "#FFFFFF", borderColor: "#E5E5E5" }}>
              <span className="text-xs font-extrabold" style={{ color: "#006A71" }}>BHIM</span>
            </div>
          </div>
        </div>

        <div style={{ height: "1px", background: "rgba(0,0,0,0.1)", marginBottom: "24px" }} />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs"
          style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
          <span>{footerContent.footer_copyright_text.replace('{year}', String(new Date().getFullYear()))}</span>
          <div className="flex gap-6">
            <Link to={footerContent.footer_privacy_url} className="footer-link">{footerContent.footer_privacy_label}</Link>
            <Link to={footerContent.footer_shipping_url} className="footer-link">{footerContent.footer_shipping_label}</Link>
            <Link to={footerContent.footer_returns_url} className="footer-link">{footerContent.footer_returns_label}</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
