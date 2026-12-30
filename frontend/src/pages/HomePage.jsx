import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { Helmet } from "react-helmet-async"
import { createPortal } from "react-dom"
import { ArrowRight, Shield, CheckCircle, Star, Palette, Sparkles, Zap, Award, TrendingUp, Package, Droplet, Clock, Globe } from "lucide-react"
import { fetchProducts } from "../services/productService"
import { supabase } from "../lib/supabase"
import ProductCard from "../components/ProductCard"
import { useWholesaler } from "../hooks/useWholesaler"
import { getStartingProductPrice } from "../utils/productPricing"
import SkeletonCard from "../components/SkeletonCard"
import ScrollReveal from "../components/ScrollReveal"
import ReviewsSection from "../components/ReviewsSection"
import WhyKustomKoatsNeon from "../components/WhyKustomKoatsNeon"
import PageBanner from "../components/PageBanner"

const PX = "px-6 lg:px-12 xl:px-20"

/* --- Hero Section --- */
function HeroSection() {
  return (
    <section
      className="hero-section relative w-full overflow-hidden"
      style={{ width: "100vw", background: "#000000" }}
    >
      {/* Responsive CSS */}
      <style>{`
        .hero-section {
          height: 100vh;
          min-height: 600px;
        }
        @supports (height: 100svh) {
          .hero-section {
            height: 100svh;
          }
        }

        /* Single wrapper ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â all children share the same left edge */
        .hero-content {
          position: absolute;
          top: 120px;
          left: 0;
          right: 0;
          padding-left: 7%;
          padding-right: 7%;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .hero-content > * {
          margin-left: 0;
          text-align: left;
        }

        .hero-eyebrow {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 20px;
          font-weight: 400;
          letter-spacing: 3px;
          line-height: 1;
          color: #FFFFFF;
          margin-bottom: 12px;
          text-align: left;
        }

        .hero-heading-text {
          font-family: 'Bebas Neue', sans-serif;
          font-weight: 400;
          font-size: 86px;
          line-height: 0.94;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: #FFFFFF;
          text-align: left;
          margin-bottom: 0;
          width: 380px;
          max-width: 380px;
        }

        .hero-button-wrap {
          margin-top: 55px;
          text-align: left;
        }

        /* Tablet */
        @media (min-width: 768px) and (max-width: 1023px) {
          .hero-content {
            top: 120px;
          }
          .hero-heading-text {
            font-size: 72px;
            width: 340px;
            max-width: 340px;
          }
        }

        /* Mobile */
        @media (max-width: 767px) {
          .hero-content {
            top: 80px;
            transform: none;
            padding-left: 6px;
            padding-right: 6px;
          }
          .hero-heading-text {
            font-size: clamp(78px, 24vw, 104px);
            line-height: 0.91;
            width: 100%;
            max-width: 100%;
            letter-spacing: -1px;
          }
          .hero-eyebrow {
            font-size: 22px;
            letter-spacing: 3px;
            margin-bottom: 10px;
          }
          .hero-button-wrap {
            margin-top: 28px;
            width: auto;
          }
          .hero-cta-btn {
            width: 220px !important;
            max-width: 220px !important;
            height: 58px !important;
            font-size: 20px !important;
            border-radius: 4px !important;
          }
        }
      `}</style>
      
      {/* Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ 
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center center",
          zIndex: 0
        }}
      >
        <source src="/Kustom Koats Hero Page.mov" type="video/mp4" />
      </video>
      
      {/* Dark Overlay */}
      <div 
        className="absolute inset-0"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0, 0, 0, 0.30)",
          zIndex: 1
        }}
      />
      
      {/* Hero Content ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â single wrapper, all children share same left edge */}
      <div className="hero-content">

        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
        >
          <p className="hero-eyebrow">INSPIRED BY PASSION</p>
        </motion.div>

        {/* Main Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
        >
          <h1 className="hero-heading-text">
            MAKE YOUR<br />
            PRESENCE<br />
            FEEL<br />
            IMPOSSIBLE<br />
            TO IGNORE
          </h1>
        </motion.div>

        {/* CTA Button */}
        <motion.div
          className="hero-button-wrap"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
        >
          <Link
            to="/category/xtreme-kolorz"
            className="hero-cta-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "12px",
              width: "220px",
              height: "62px",
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "21px",
              fontWeight: 400,
              letterSpacing: "1.5px",
              background: "#FFFFFF",
              color: "#000000",
              border: "none",
              borderRadius: "3px",
              textDecoration: "none",
              textTransform: "uppercase",
              justifyContent: "center",
              transition: "all 0.3s ease"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.05)"
              e.currentTarget.style.boxShadow = "0 8px 24px rgba(255,255,255,0.3)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)"
              e.currentTarget.style.boxShadow = "none"
            }}
          >
            DISCOVER MORE
            <ArrowRight size={20} />
          </Link>
        </motion.div>

      </div>
    </section>
  )
}

/* --- Featured Categories Section (After Hero) --- */
function FeaturedCategoriesSection() {
  const [dbCategories, setDbCategories] = useState([])
  const [categoryProducts, setCategoryProducts] = useState({})
  const [loading, setLoading] = useState(true)
  const scrollRef = useRef(null)
  const isPausedRef = useRef(false)
  const activeIndexRef = useRef(0)

  useEffect(() => {
    const loadCategoryData = async () => {
      setLoading(true)
      try {
        // Load all active categories from DB
        const { data: catsData } = await supabase
          .from('categories')
          .select('id, name, slug, image_url')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })

        const cats = catsData || []
        setDbCategories(cats)

        // For each category, fetch showcase or fallback product
        const showcaseRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/category-showcase`)
        const showcaseData = await showcaseRes.json().catch(() => ({ success: false }))

        const showcaseMap = {}
        if (showcaseData?.success && showcaseData.data) {
          showcaseData.data.forEach(item => {
            if (item.products) showcaseMap[item.category] = item.products
          })
        }

        const productsMap = {}
        await Promise.all(cats.map(async (cat) => {
          if (showcaseMap[cat.name]) {
            productsMap[cat.name] = showcaseMap[cat.name]
          } else {
            const data = await fetchProducts({ category: cat.name, limit: 1 })
            productsMap[cat.name] = data[0] || null
          }
        }))
        setCategoryProducts(productsMap)
      } catch (error) {
        console.error('Failed to load categories:', error)
      } finally {
        setLoading(false)
      }
    }
    loadCategoryData()
  }, [])

  const categories = dbCategories
    .filter(cat => cat.name.toLowerCase() !== 'wholesale') // Exclude Wholesale category
    .map(cat => ({
      title: cat.name,
      slug: cat.slug,
      image: cat.image_url || '/categories/image.png',
      link: `/category/${cat.slug}`,
      product: categoryProducts[cat.name] || null,
    }))

  // Auto-scroll the mobile carousel
  useEffect(() => {
    if (categories.length === 0) return
    const interval = setInterval(() => {
      if (isPausedRef.current) return
      const container = scrollRef.current
      if (!container) return
      const children = Array.from(container.children)
      if (children.length === 0) return
      const nextIndex = (activeIndexRef.current + 1) % children.length
      activeIndexRef.current = nextIndex
      const target = children[nextIndex]
      if (target) container.scrollTo({ left: target.offsetLeft, behavior: 'smooth' })
    }, 1000)
    return () => clearInterval(interval)
  }, [categories.length])

  const pauseAutoScroll = () => {
    isPausedRef.current = true
    clearTimeout(pauseAutoScroll._timer)
    pauseAutoScroll._timer = setTimeout(() => { isPausedRef.current = false }, 5000)
  }

  return (
    <section className={`w-full py-16 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <div className="max-w-7xl mx-auto">
        {/* Mobile: Horizontal Scroll */}
        <div
          ref={scrollRef}
          onTouchStart={pauseAutoScroll}
          onMouseDown={pauseAutoScroll}
          onWheel={pauseAutoScroll}
          className="md:hidden flex gap-4 overflow-x-auto pb-4 pl-1 snap-x snap-mandatory scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}>
          {categories.map((category) => {
            const product = Array.isArray(category.product) ? category.product[0] : category.product
            const displayImage = product?.images?.[0] || category.image
            return (
              <div key={category.title} className="flex-shrink-0 w-[72vw] snap-start">
                <Link to={category.link} className="relative group block">
                  <div className="relative aspect-[4/3] rounded-lg mb-4 overflow-hidden">
                    {loading ? (
                      <div className="w-full h-full bg-gray-200 animate-pulse" />
                    ) : (
                      <img src={displayImage} alt={category.title}
                        className="w-full h-full object-contain bg-white transition-transform duration-500 group-hover:scale-105"
                        onError={e => { e.target.src = '/categories/image.png' }} />
                    )}
                  </div>
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>{category.title}</p>
                    <h3 className="text-2xl font-bold" style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>{category.title}</h3>
                    <div className="inline-block text-sm font-bold tracking-wider uppercase transition-colors group-hover:text-[#CA2A31]"
                      style={{ fontFamily: "'Inter', sans-serif", color: "#000000", borderBottom: "2px solid #CA2A31", paddingBottom: "2px" }}>
                      VIEW PRODUCTS
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>

        {/* Desktop: Grid */}
        <div className="hidden md:grid gap-8" style={{ gridTemplateColumns: `repeat(${Math.min(categories.length, 4)}, 1fr)` }}>
          {categories.map((category, idx) => {
            const product = Array.isArray(category.product) ? category.product[0] : category.product
            const displayImage = product?.images?.[0] || category.image
            return (
              <ScrollReveal key={category.title} delay={idx * 0.15}>
                <Link to={category.link} className="relative group block">
                  <div className="relative aspect-[4/3] rounded-lg mb-4 overflow-hidden">
                    {loading ? (
                      <div className="w-full h-full bg-gray-200 animate-pulse" />
                    ) : (
                      <img src={displayImage} alt={category.title}
                        className="w-full h-full object-contain bg-white transition-transform duration-500 group-hover:scale-105"
                        onError={e => { e.target.src = '/categories/image.png' }} />
                    )}
                  </div>
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>{category.title}</p>
                    <h3 className="text-2xl font-bold" style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>{category.title}</h3>
                    <div className="inline-block text-sm font-bold tracking-wider uppercase transition-colors group-hover:text-[#CA2A31]"
                      style={{ fontFamily: "'Inter', sans-serif", color: "#000000", borderBottom: "2px solid #CA2A31", paddingBottom: "2px" }}>
                      VIEW PRODUCTS
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* --- Xtreme Kolorz Section --- */
function XtremeKolorzSection() {
  const categories = [
    { name: 'Solid+', image: '/categories/solid-pearls.jpg', to: '/category/xtreme-kolorz/solid' },
    { name: 'Interference+', image: '/categories/interference-pearls.jpg', to: '/category/xtreme-kolorz/interference' },
    { name: 'Carbon+', image: '/categories/carbon-pearls.jpg', to: '/category/xtreme-kolorz/carbon' },
    { name: 'OEM+', image: '/categories/oem-pearls.jpg', to: '/category/xtreme-kolorz/oem' },
    { name: 'Special Effect+', image: '/categories/special-effect-pearls.jpg', to: '/category/xtreme-kolorz/special-effect' },
    { name: 'Chroma Effect+', image: '/categories/chroma-pearls.jpg', to: '/category/xtreme-kolorz/chroma' },
  ]

  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-bold mb-3 tracking-wider uppercase" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>
              XTREME KOLORZ
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4"
              style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
              Six Pearl Families
            </h2>
            <p className="text-base max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
              Each category offers unique characteristics and visual effects for automotive applications
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-8">
            {categories.map((category, idx) => (
              <ScrollReveal key={category.name} delay={idx * 0.1}>
                <Link to={category.to} 
                  className="group block text-center transition-all duration-300 hover:opacity-80"
                >
                  <div className="relative aspect-square mb-4 overflow-hidden rounded-lg">
                    <img 
                      src={category.image} 
                      alt={category.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        e.target.style.display = 'none'
                        e.target.parentElement.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-gray-100"><div class="text-center px-4"><div class="text-4xl font-bold" style="color: #000000; opacity: 0.1;">KK</div></div></div>`
                      }}
                    />
                  </div>
                  <h3 className="text-sm font-semibold group-hover:text-[#CA2A31] transition-colors" 
                    style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>
                    {category.name}
                  </h3>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Xtreme Wrap Section --- */
function XtremeWrapSection() {
  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6"
            style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
            Xtreme Wrap
          </h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
            Professional grade vinyl wraps with pearl finishes
          </p>
          <Link
            to="/category/xtreme-wrap"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
            style={{ 
              background: "#CA2A31", 
              color: "#FFFFFF",
              fontFamily: "'Inter', sans-serif" 
            }}
          >
            Explore Wraps <ArrowRight size={20} />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Accessories Section --- */
function AccessoriesSection() {
  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#F8F8F8", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4"
              style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
              Accessories
            </h2>
            <p className="text-base max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
              Complete your custom finish with professional tools and accessories
            </p>
          </div>
          <div className="text-center">
            <Link
              to="/shop/accessories"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ 
                border: "2px solid #000000",
                color: "#000000",
                fontFamily: "'Inter', sans-serif" 
              }}
            >
              View All Accessories <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Kustom Signature Series Section --- */
function SignatureSeriesSection() {
  const { userType } = useWholesaler()
  const [subcategory, setSubcategory] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch subcategory info
        const { data: sub, error: subError } = await supabase
          .from('subcategories')
          .select('id, name, slug, image_url, description')
          .eq('slug', 'kustom-sigunatures')
          .single()
        console.log('[SignatureSeries] sub:', sub, 'error:', subError)
        setSubcategory(sub)

        // Fetch products in this subcategory
        if (sub?.id) {
          const { data: prods, error: prodsError } = await supabase
            .from('products')
            .select('id, name, price, wholesale_price, dealer_price, variants, has_variants, images, category, subcategory_id')
            .eq('subcategory_id', sub.id)
            .limit(6)
          console.log('[SignatureSeries] prods:', prods, 'error:', prodsError)
          setProducts(prods || [])
        } else {
          // fallback: latest products
          const data = await fetchProducts({ limit: 6 })
          setProducts(data)
        }
      } catch (error) {
        console.error('Failed to load signature series:', error)
        const data = await fetchProducts({ limit: 6 })
        setProducts(data)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-2 tracking-wider uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif", color: "#000000", letterSpacing: "3px" }}>
              KUSTOM SIGNATURE SERIES
            </h2>
            {subcategory?.description && (
              <p className="text-sm md:text-base mt-3" style={{ color: "#666666", fontFamily: "'Inter', sans-serif", maxWidth: 600, margin: '12px auto 0' }}>
                {subcategory.description}
              </p>
            )}
          </div>

          {/* Products List - Image + Text Layout */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 lg:gap-12">
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-gray-200 rounded-lg mb-4"></div>
                  <div className="h-6 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded mb-3 w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 lg:gap-12">
              {products.map((product) => (
                <ScrollReveal key={product.id}>
                  <Link to={`/products/${product.id}`} className="group block">
                    {/* Product Image */}
                    <div className="relative aspect-square overflow-hidden rounded-lg mb-4">
                      <img 
                        src={product.images?.[0] || '/categories/image.png'}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        onError={(e) => {
                          e.target.src = '/categories/image.png'
                        }}
                      />
                    </div>
                    
                    {/* Product Name */}
                    <h3 
                      className="text-base md:text-lg lg:text-xl font-bold mb-2 transition-colors group-hover:text-[#CA2A31]"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#000000",
                        lineHeight: "1.4"
                      }}
                    >
                      {product.name}
                    </h3>
                    
                    {/* Category */}
                    <p 
                      className="text-xs md:text-sm mb-3"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#666666"
                      }}
                    >
                      {product.category}
                    </p>
                    
                    {/* Price */}
                    {product.price && (
                      <p 
                        className="text-base md:text-lg font-bold mb-3"
                        style={{ 
                          fontFamily: "'Inter', sans-serif", 
                          color: "#000000"
                        }}
                      >
                        {'₹'}{getStartingProductPrice(product, userType).toLocaleString('en-IN')}
                      </p>
                    )}
                    
                    {/* Read More Link */}
                    <div
                      className="inline-flex items-center gap-2 text-xs md:text-sm font-medium transition-all group-hover:gap-3"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#CA2A31"
                      }}
                    >
                      Know More
                      <ArrowRight size={14} />
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                No products available
              </p>
            </div>
          )}

          {/* View All Button */}
          <div className="text-center mt-16">
            <Link
              to="/category/xtreme-kolorz/kustom-sigunatures"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
              style={{ background: "#000000", color: "#FFFFFF", fontFamily: "'Inter', sans-serif" }}
            >
              View All Products <Star size={20} />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Real Candy Section --- */
function RealCandySection() {
  const { userType } = useWholesaler()
  const [subcategory, setSubcategory] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch subcategory info
        const { data: sub } = await supabase
          .from('subcategories')
          .select('id, name, slug, image_url, description')
          .eq('slug', 'real-candy')
          .single()
        setSubcategory(sub)

        // Fetch products in this subcategory
        if (sub?.id) {
          const { data: prods } = await supabase
            .from('products')
            .select('id, name, price, wholesale_price, dealer_price, variants, has_variants, images, category, subcategory_id')
            .eq('subcategory_id', sub.id)
            .limit(6)
          setProducts(prods || [])
        } else {
          const data = await fetchProducts({ limit: 6, category: 'Xtreme Kolorz' })
          setProducts(data)
        }
      } catch (error) {
        console.error('Failed to load candy products:', error)
        const data = await fetchProducts({ limit: 6, category: 'Xtreme Kolorz' })
        setProducts(data)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            {subcategory?.image_url && (
              <div className="w-full max-h-64 overflow-hidden rounded-xl mb-8">
                <img src={subcategory.image_url} alt={subcategory.name}
                  className="w-full h-64 object-cover"
                  onError={e => e.target.style.display = 'none'} />
              </div>
            )}
            <h2 className="text-3xl md:text-5xl font-bold mb-2 tracking-wider uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif", color: "#000000", letterSpacing: "3px" }}>
              REAL CANDY
            </h2>
            {subcategory?.description && (
              <p className="text-sm md:text-base mt-3" style={{ color: "#666666", fontFamily: "'Inter', sans-serif", maxWidth: 600, margin: '12px auto 0' }}>
                {subcategory.description}
              </p>
            )}
          </div>

          {/* Products List - Image + Text Layout */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 lg:gap-12">
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-gray-200 rounded-lg mb-4"></div>
                  <div className="h-6 bg-gray-200 rounded mb-2 w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded mb-3 w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 lg:gap-12">
              {products.map((product) => (
                <ScrollReveal key={product.id}>
                  <Link to={`/products/${product.id}`} className="group block">
                    {/* Product Image */}
                    <div className="relative aspect-square overflow-hidden rounded-lg mb-4 bg-white">
                      <img 
                        src={product.images?.[0] || '/categories/image.png'}
                        alt={product.name}
                        className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                        onError={(e) => {
                          e.target.src = '/categories/image.png'
                        }}
                      />
                    </div>
                    
                    {/* Product Name */}
                    <h3 
                      className="text-base md:text-lg lg:text-xl font-bold mb-2 transition-colors group-hover:text-[#CA2A31]"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#000000",
                        lineHeight: "1.4"
                      }}
                    >
                      {product.name}
                    </h3>
                    
                    {/* Category */}
                    <p 
                      className="text-xs md:text-sm mb-3"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#666666"
                      }}
                    >
                      {product.category}
                    </p>
                    
                    {/* Price */}
                    {product.price && (
                      <p 
                        className="text-base md:text-lg font-bold mb-3"
                        style={{ 
                          fontFamily: "'Inter', sans-serif", 
                          color: "#000000"
                        }}
                      >
                        {'₹'}{getStartingProductPrice(product, userType).toLocaleString('en-IN')}
                      </p>
                    )}
                    
                    {/* Read More Link */}
                    <div
                      className="inline-flex items-center gap-2 text-xs md:text-sm font-medium transition-all group-hover:gap-3"
                      style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        color: "#CA2A31"
                      }}
                    >
                      Know More
                      <ArrowRight size={14} />
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                No products available
              </p>
            </div>
          )}

          {/* View All Button */}
          <div className="text-center mt-16">
            <Link
              to="/category/xtreme-kolorz/real-candy"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
              style={{ background: "#000000", color: "#FFFFFF", fontFamily: "'Inter', sans-serif" }}
            >
              View All Products <Star size={20} />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Find Your Finish Section --- */
function FindYourFinishSection() {
  const finishes = [
    { name: "Metallic", icon: <Sparkles size={32} />, description: "Classic shimmer with depth" },
    { name: "Candy", icon: <Palette size={32} />, description: "Transparent color layers" },
    { name: "Pearl", icon: <Award size={32} />, description: "Multi-dimensional flip" },
    { name: "Chroma", icon: <Zap size={32} />, description: "Extreme color shifting" },
  ]

  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-bold mb-3 tracking-wider uppercase" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>
              FIND YOUR FINISH
            </p>
            <h2 className="text-3xl md:text-4xl font-bold"
              style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
              Discover Your Perfect Look
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {finishes.map((finish, idx) => (
              <ScrollReveal key={finish.name} delay={idx * 0.1}>
                <div className="text-center p-6 rounded-lg transition-all duration-300 hover:shadow-xl"
                  style={{ background: "#F8F8F8" }}>
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
                    style={{ background: "rgba(255, 0, 0, 0.05)", color: "#CA2A31" }}>
                    {finish.icon}
                  </div>
                  <h3 className="text-lg font-bold mb-3" style={{ color: "#000000", fontFamily: "'Inter', sans-serif" }}>
                    {finish.name}
                  </h3>
                  <p className="text-sm" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                    {finish.description}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Built With Kustom Koats Section --- */
function BuiltWithKKSection() {
  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-sm font-bold mb-3 tracking-wider uppercase" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>
            SHOWCASE
          </p>
          <h2 className="text-3xl md:text-4xl font-bold mb-6"
            style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
            Built With Kustom Koats
          </h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
            See what professionals are creating with our premium pearls
          </p>
          <Link
            to="/kulture/projects"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
            style={{ 
              background: "#CA2A31", 
              color: "#FFFFFF",
              fontFamily: "'Inter', sans-serif" 
            }}
          >
            View Projects <ArrowRight size={20} />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Kustom Kulture Section --- */
function KustomKultureSection() {
  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#FFFFFF" }}>
      <ScrollReveal>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sm font-bold mb-3 tracking-wider uppercase" style={{ color: "#CA2A31", fontFamily: "'Inter', sans-serif" }}>
              KUSTOM KULTURE
            </p>
            <h2 className="text-3xl md:text-4xl font-bold"
              style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
              Stories From The Garage
            </h2>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/kulture/journal" className="px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ background: "#F8F8F8", color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              Kustom Journal
            </Link>
            <Link to="/kulture/events" className="px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ background: "#F8F8F8", color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              Events
            </Link>
            <Link to="/kulture/how-to" className="px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ background: "#F8F8F8", color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              How-To Guides
            </Link>
            <Link to="/kulture/university" className="px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ background: "#F8F8F8", color: "#000000", fontFamily: "'Inter', sans-serif" }}>
              KK University
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- First Order Discount Section --- */
function FirstOrderSection() {
  return (
    <section className={`w-full py-12 ${PX}`} style={{ background: "#CA2A31" }}>
      <ScrollReveal>
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-3xl md:text-4xl font-bold mb-6" style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#FFFFFF" }}>
            Get 10% Off Your First Order
          </h3>
          <p className="text-lg mb-8" style={{ color: "#FFFFFF", fontFamily: "'Inter', sans-serif" }}>
            Join our community and receive exclusive discounts on premium automotive pearls
          </p>
          <Link
            to="/category/xtreme-kolorz"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
            style={{ 
              background: "#FFFFFF", 
              color: "#000000",
              fontFamily: "'Inter', sans-serif" 
            }}
          >
            Shop Now <ArrowRight size={20} />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Why Kustom Koats Premium Section --- */
function WhyKustomKoatsSection() {
  const features = [
    {
      icon: "/Spray Gun.png",
      title: "PREMIUM AUTOMOTIVE FINISHES",
      subtitle: "EXTREME COLOR EFFECTS",
      description: "Designed + grade coatings exclusively used by enthusiasts. Topped for the highest quality material for ultimate results and standout finish."
    },
    {
      icon: "/Chameleone.png",
      title: "BUILD TO LAST",
      subtitle: "",
      description: "Durable, high - performance materials stand the test of time - providing lasting impact and unforgettable looks"
    },
    {
      icon: "/Sheild.png",
      title: "TRUSTED FORMULAS",
      subtitle: "WORLDWIDE",
      description: "Time-tested, commercial color chemistries proven to deliver vivid, long-lasting and unforgettable looks"
    },
    {
      icon: "/Globe.png",
      title: "",
      subtitle: "",
      description: ""
    }
  ]

  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    let scrollPosition = 0
    const scrollSpeed = 1
    const cardWidth = 280 + 24
    const totalWidth = cardWidth * features.length

    const scroll = () => {
      scrollPosition += scrollSpeed
      if (scrollPosition >= totalWidth) {
        scrollPosition = 0
      }
      container.scrollLeft = scrollPosition
    }

    const intervalId = setInterval(scroll, 30)
    const handlePointerEnter = () => clearInterval(intervalId)

    container.addEventListener('mouseenter', handlePointerEnter)
    container.addEventListener('touchstart', handlePointerEnter)

    return () => {
      clearInterval(intervalId)
      container.removeEventListener('mouseenter', handlePointerEnter)
      container.removeEventListener('touchstart', handlePointerEnter)
    }
  }, [features.length])

  return (
    <section 
      className="relative w-full py-20 overflow-hidden"
      style={{ 
        background: "linear-gradient(135deg, #0a0a0a 0%, #1a0a2e 50%, #0a1a2e 100%)",
        position: "relative"
      }}
    >
      {/* Neon glow effects */}
      <div 
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "200px",
          height: "100%",
          background: "linear-gradient(90deg, rgba(255, 0, 255, 0.3) 0%, transparent 100%)",
          filter: "blur(80px)",
          pointerEvents: "none"
        }}
      />
      <div 
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: "200px",
          height: "100%",
          background: "linear-gradient(270deg, rgba(0, 150, 255, 0.3) 0%, transparent 100%)",
          filter: "blur(80px)",
          pointerEvents: "none"
        }}
      />

      <div className={`relative max-w-7xl mx-auto ${PX}`}>
        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs md:text-sm font-bold tracking-[0.3em] uppercase mb-4"
            style={{ color: "#999999", fontFamily: "'Inter', sans-serif" }}>
            WHY KUSTOM KOATS ?
          </p>
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-6"
            style={{ 
              fontFamily: "'Rajdhani', sans-serif", 
              color: "#FFFFFF",
              letterSpacing: "0.05em",
              textTransform: "uppercase"
            }}>
            PREMIUM FINISHES. MAXIMUM IMPACT.
          </h2>
          <p className="text-sm md:text-base max-w-3xl mx-auto leading-relaxed"
            style={{ color: "#CCCCCC", fontFamily: "'Inter', sans-serif" }}>
            At Kustom Koats, we don't just make colors - we create automotive excellence.<br/>
            Engineered for performance. Design to turn heads.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px"
          style={{ background: "rgba(255, 255, 255, 0.1)" }}>
          {features.map((feature, idx) => (
            <div
              key={idx}
              className="relative group"
              style={{
                background: "rgba(10, 10, 10, 0.8)",
                backdropFilter: "blur(10px)",
                padding: "40px 24px",
                minHeight: "400px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-start",
                textAlign: "center",
                position: "relative",
                overflow: "hidden"
              }}
            >
              {/* Hover neon border effect */}
              <div 
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{
                  background: `linear-gradient(180deg, 
                    ${idx === 0 ? 'rgba(255, 0, 255, 0.3)' : 
                      idx === 1 ? 'rgba(138, 43, 226, 0.3)' : 
                      idx === 2 ? 'rgba(255, 0, 128, 0.3)' : 
                      'rgba(0, 150, 255, 0.3)'} 0%, 
                    transparent 100%)`,
                  pointerEvents: "none"
                }}
              />

              {/* Icon */}
              <div 
                className="mb-8 transition-all duration-500 group-hover:scale-110"
                style={{
                  filter: `drop-shadow(0 0 20px ${
                    idx === 0 ? '#FF00FF80' : 
                    idx === 1 ? '#8A2BE280' : 
                    idx === 2 ? '#FF008080' : 
                    '#0096FF80'
                  })`
                }}
              >
                <img 
                  src={feature.icon} 
                  alt={feature.title}
                  style={{
                    width: '80px',
                    height: '80px',
                    objectFit: 'contain'
                  }}
                />
              </div>

              {/* Title */}
              {feature.title && (
                <h3 
                  className="text-sm md:text-base font-bold tracking-wider uppercase mb-2"
                  style={{ 
                    color: "#FFFFFF", 
                    fontFamily: "'Inter', sans-serif",
                    letterSpacing: "0.1em",
                    lineHeight: "1.4"
                  }}
                >
                  {feature.title}
                </h3>
              )}

              {/* Subtitle */}
              {feature.subtitle && (
                <p 
                  className="text-xs font-bold tracking-widest uppercase mb-6"
                  style={{ 
                    color: idx === 0 ? '#FF00FF' : 
                           idx === 1 ? '#8A2BE2' : 
                           idx === 2 ? '#FF0080' : 
                           '#0096FF',
                    fontFamily: "'Inter', sans-serif",
                    letterSpacing: "0.15em"
                  }}
                >
                  {feature.subtitle}
                </p>
              )}

              {/* Description */}
              {feature.description && (
                <p 
                  className="text-xs md:text-sm leading-relaxed"
                  style={{ 
                    color: "#AAAAAA", 
                    fontFamily: "'Inter', sans-serif",
                    lineHeight: "1.7"
                  }}
                >
                  {feature.description}
                </p>
              )}

              {/* Decorative line */}
              <div 
                className="absolute bottom-0 left-1/2 transform -translate-x-1/2 h-0.5 transition-all duration-500 group-hover:w-3/4"
                style={{
                  width: "30%",
                  background: idx === 0 ? '#FF00FF' : 
                             idx === 1 ? '#8A2BE2' : 
                             idx === 2 ? '#FF0080' : 
                             '#0096FF',
                  boxShadow: `0 0 10px ${
                    idx === 0 ? '#FF00FF' : 
                    idx === 1 ? '#8A2BE2' : 
                    idx === 2 ? '#FF0080' : 
                    '#0096FF'
                  }`
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* --- CTA Section --- */
function CTASection() {
  return (
    <section className={`w-full py-12 ${PX}`} 
      style={{ 
        background: "linear-gradient(135deg, #F8F8F8 0%, #FFFFFF 100%)",
        borderTop: "1px solid rgba(0, 0, 0, 0.1)",
        borderBottom: "1px solid rgba(0, 0, 0, 0.1)"
      }}>
      <ScrollReveal>
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-3xl md:text-4xl font-bold mb-6" style={{ fontFamily: "'Rajdhani', 'Inter', sans-serif", color: "#000000" }}>
            Ready to Transform Your Project?
          </h3>
          <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
            Browse our complete catalog and discover premium automotive coatings
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-[#CA2A31] hover:bg-[#CC0000] text-white px-8 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              <Star size={20} />
              Explore Products
            </Link>
            
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-transparent border-2 border-black/20 text-black hover:border-[#CA2A31] hover:text-[#CA2A31] px-8 py-4 rounded-lg font-bold transition-all duration-300"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Contact Us
              <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Newsletter Subscribe Section --- */
function NewsletterSection() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      setMessage('Please enter a valid email address')
      return
    }

    setLoading(true)
    setMessage('')

    // Simulate newsletter subscription
    setTimeout(() => {
      setMessage('Thank you for subscribing!')
      setEmail('')
      setLoading(false)
    }, 1500)
  }

  return (
    <section className={`w-full py-16 ${PX}`} style={{ background: "#FFFFFF", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs font-bold mb-3 tracking-[0.15em] uppercase" 
            style={{ color: "#999999", fontFamily: "'Inter', sans-serif" }}>
            GET LATEST MINIMALISM NEWS
          </p>
          <h2 className="text-3xl md:text-4xl font-normal mb-6"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: "#000000", fontWeight: 400 }}>
            Newsletter Subscribe
          </h2>
          <p className="text-base mb-8 max-w-md mx-auto" 
            style={{ color: "#666666", fontFamily: "'Inter', sans-serif", lineHeight: "1.6" }}>
            It only takes a second to be the first to find out about our news and promotions.
          </p>

          {/* Email Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto mb-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              disabled={loading}
              className="flex-1 px-5 py-3.5 rounded-md text-sm outline-none transition-all"
              style={{ 
                border: "1px solid #E5E5E5",
                fontFamily: "'Inter', sans-serif",
                color: "#000000",
                background: "#FFFFFF"
              }}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3.5 rounded-md font-medium text-sm uppercase tracking-wider transition-all hover:opacity-90 disabled:opacity-50"
              style={{ 
                background: "#000000", 
                color: "#FFFFFF",
                fontFamily: "'Inter', sans-serif"
              }}
            >
              {loading ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>

          {/* Message */}
          {message && (
            <p className="text-sm" style={{ 
              color: message.includes('Thank') ? '#16A34A' : '#EF4444',
              fontFamily: "'Inter', sans-serif" 
            }}>
              {message}
            </p>
          )}
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Follow Us Section --- */
function FollowUsSection() {
  const socialLinks = [
    { 
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      ), 
      label: 'Facebook', 
      url: 'https://facebook.com/kustomkoats',
      color: '#1877F2'
    },
    { 
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
        </svg>
      ), 
      label: 'Twitter', 
      url: 'https://twitter.com/kustomkoats',
      color: '#1DA1F2'
    },
    { 
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/>
        </svg>
      ), 
      label: 'Instagram', 
      url: 'https://instagram.com/kustomkoats',
      color: '#E4405F'
    },
    { 
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      ), 
      label: 'LinkedIn', 
      url: 'https://linkedin.com/company/kustomkoats',
      color: '#0A66C2'
    },
    { 
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      ), 
      label: 'YouTube', 
      url: 'https://youtube.com/@kustomkoats',
      color: '#CA2A31'
    }
  ]

  return (
    <section className={`w-full py-16 ${PX}`} style={{ background: "#FAFAFA", position: "relative", zIndex: 5 }}>
      <ScrollReveal>
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-normal mb-6"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: "#000000", fontWeight: 400 }}>
            Follow Us
          </h2>
          <p className="text-base mb-10 max-w-md mx-auto" 
            style={{ color: "#666666", fontFamily: "'Inter', sans-serif", lineHeight: "1.6" }}>
            It only takes a second to be the first to find out about our news and promotions.
          </p>

          {/* Social Icons */}
          <div className="flex justify-center items-center gap-4">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
                style={{ 
                  border: "1px solid #E5E5E5",
                  background: "#FFFFFF",
                  color: "#666666"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = social.color
                  e.currentTarget.style.color = '#FFFFFF'
                  e.currentTarget.style.borderColor = social.color
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#FFFFFF'
                  e.currentTarget.style.color = '#666666'
                  e.currentTarget.style.borderColor = '#E5E5E5'
                }}
                aria-label={social.label}
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}

/* --- Fixed Video Transition with Parallax Content --- */
// Parallax section with truly fixed background using Portal
function FixedVideoTransition() {
  const sectionRef = useRef(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const handleScroll = () => {
      const rect = section.getBoundingClientRect()
      const windowHeight = window.innerHeight
      
      // Check if section is in viewport
      const inView = rect.top < windowHeight && rect.bottom > 0
      setIsVisible(inView)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  return (
    <>
      {/* Fixed background rendered at document.body level via Portal */}
      {isVisible && createPortal(
        <>
          {/* Fixed background image */}
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: 'url(/og-image.png)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              zIndex: 6, // Higher than other sections (which are at 5)
              pointerEvents: 'none'
            }}
          />
          {/* Dark overlay */}
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(0, 0, 0, 0.4)',
              zIndex: 6, // Same as background
              pointerEvents: 'none'
            }}
          />
        </>,
        document.body
      )}

      {/* Scrollable section */}
      <section
        ref={sectionRef}
        style={{
          position: 'relative',
          minHeight: '150vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '10rem 5%',
          zIndex: 7 // Higher than background
        }}
      >
        {/* Content that scrolls over the fixed background */}
        <div
          style={{
            position: 'relative',
            zIndex: 7, // Same as section
            maxWidth: '800px',
            width: '100%',
            textAlign: 'center',
            color: '#FFFFFF'
          }}
        >
          <h2 style={{
            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
            fontWeight: 700,
            marginBottom: '2rem',
            fontFamily: "'Rajdhani', sans-serif",
            textShadow: '0 4px 30px rgba(0, 0, 0, 0.9)'
          }}>
            EXPERIENCE TRUE PARALLAX
          </h2>
          <p style={{
            fontSize: 'clamp(1.2rem, 2vw, 1.5rem)',
            marginBottom: '3rem',
            fontFamily: "'Inter', sans-serif",
            textShadow: '0 2px 15px rgba(0, 0, 0, 0.9)'
          }}>
            Scroll down and watch the background stay fixed while content moves
          </p>
        </div>
      </section>
    </>
  )
}

/* --- Main Component --- */
export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Kustom Koats - Premium Automotive Grade Pearls | 300+ Colors</title>
        <meta name="description" content="Explore 300+ automotive grade pearl colors. Xtreme Kolorz, Xtreme Wrap, Original Candy, and Signature Series. Premium quality from Kustom Koats." />
      </Helmet>

      <div className="min-h-screen">
        <PageBanner pageIdentifier="home" fallback={<HeroSection />} />
        <FeaturedCategoriesSection />
        <SignatureSeriesSection />
        <RealCandySection />
        <WhyKustomKoatsNeon />
        <NewsletterSection />
        <FollowUsSection />
        <ReviewsSection />
      </div>
    </>
  )
}

