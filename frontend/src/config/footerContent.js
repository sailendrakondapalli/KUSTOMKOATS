import { CONTACT_INFO } from './contact'

export const FOOTER_CONTENT_DEFAULTS = {
  footer_brand_name: 'KUSTOM KOATS',
  footer_tagline: CONTACT_INFO.company.tagline,
  footer_description: 'Premium automotive grade pearls, vinyl wraps, and accessories for professional custom finishes. Specializing in Xtreme Kolorz pearls, Xtreme Wrap vinyl films, and professional automotive accessories.',
  company_address: CONTACT_INFO.company.fullAddress,
  company_phone: CONTACT_INFO.phone,
  company_email: CONTACT_INFO.email.info,
  footer_website: CONTACT_INFO.website,
  footer_website_url: `https://${CONTACT_INFO.website}`,
  footer_product_categories_heading: 'Product Categories',
  footer_quick_links_heading: 'Quick Links',
  footer_community_heading: 'Join Kustom Kulture',
  footer_community_tagline: 'Where customization has no limits.',
  footer_community_description: 'Join the Kustom Kulture community and connect with people who love making their rides truly their own. Discover custom builds, share your projects, get inspiration, exchange tips and tricks, know more about your and be part of a community built around the passion for customization.',
  footer_community_motto: 'Your ride. Your style. Your Kulture.',
  footer_community_button_text: "Join Kustom Kulture — It's Free",
  footer_community_url: 'https://www.facebook.com/share/g/1FG2dbZosN/',
  footer_payment_label: 'WE ACCEPT',
  footer_copyright_text: '© {year} Kustom Koats. All rights reserved.',
  footer_privacy_label: 'Privacy Policy',
  footer_privacy_url: '/privacy-policy',
  footer_shipping_label: 'Shipping',
  footer_shipping_url: '/shipping-policy',
  footer_returns_label: 'Returns',
  footer_returns_url: '/refund-policy',
}

export const FOOTER_CONTENT_CACHE_KEY = 'kk_footer_content_v1'

export function getCachedFooterContent() {
  try {
    const cached = window.localStorage.getItem(FOOTER_CONTENT_CACHE_KEY)
    if (!cached) return null
    const parsed = JSON.parse(cached)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return Object.fromEntries(
      Object.entries(FOOTER_CONTENT_DEFAULTS).map(([key, fallback]) => [key, parsed[key] ?? fallback])
    )
  } catch {
    return null
  }
}

export function cacheFooterContent(content) {
  try {
    const safeContent = Object.fromEntries(
      Object.entries(FOOTER_CONTENT_DEFAULTS).map(([key, fallback]) => [key, content[key] ?? fallback])
    )
    window.localStorage.setItem(FOOTER_CONTENT_CACHE_KEY, JSON.stringify(safeContent))
  } catch {
    // The footer still works from server settings when browser storage is unavailable.
  }
}

export const FOOTER_CONTENT_FIELDS = [
  { key: 'footer_brand_name', label: 'Brand name' },
  { key: 'footer_tagline', label: 'Tagline' },
  { key: 'footer_description', label: 'Brand description', multiline: true },
  { key: 'company_address', label: 'Address', multiline: true },
  { key: 'company_phone', label: 'Phone number', type: 'tel' },
  { key: 'company_email', label: 'Email address', type: 'email' },
  { key: 'footer_website', label: 'Website display text' },
  { key: 'footer_website_url', label: 'Website URL', type: 'url' },
  { key: 'footer_product_categories_heading', label: 'Product Categories heading' },
  { key: 'footer_quick_links_heading', label: 'Quick Links heading' },
  { key: 'footer_community_heading', label: 'Community heading' },
  { key: 'footer_community_tagline', label: 'Community tagline' },
  { key: 'footer_community_description', label: 'Community description', multiline: true },
  { key: 'footer_community_motto', label: 'Community closing line' },
  { key: 'footer_community_button_text', label: 'Community button text' },
  { key: 'footer_community_url', label: 'Community link URL', type: 'url' },
  { key: 'footer_payment_label', label: 'Payment methods heading' },
  { key: 'footer_copyright_text', label: 'Copyright text (use {year} for the current year)' },
  { key: 'footer_privacy_label', label: 'Privacy link label' },
  { key: 'footer_privacy_url', label: 'Privacy link URL' },
  { key: 'footer_shipping_label', label: 'Shipping link label' },
  { key: 'footer_shipping_url', label: 'Shipping link URL' },
  { key: 'footer_returns_label', label: 'Returns link label' },
  { key: 'footer_returns_url', label: 'Returns link URL' },
]
