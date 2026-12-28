import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { ArrowRight, ChevronRight, Home } from 'lucide-react'
import { categoriesAPI } from '../services/apiClient'
import PageBanner from '../components/PageBanner'

function CategoryHeroBanner({ banner, categoryName }) {
  const [isMobile, setIsMobile] = useState(false)
  
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const bgImage = isMobile && banner.mobile_image_url ? banner.mobile_image_url : banner.desktop_image_url

  return (
    <section style={{ position: 'relative', background: '#000', display: 'flex', alignItems: 'center', overflow: 'hidden', width: '100%' }}>
      {bgImage && (
        <img src={bgImage} alt={banner.heading || categoryName}
          style={{ 
            display: 'block',
            width: '100%', 
            height: 'auto',
            maxWidth: '100%',
            objectFit: 'contain'
          }} 
          loading="eager" />
      )}
    </section>
  )
}

export default function CategoryPage() {
  const { categorySlug } = useParams()
  const navigate = useNavigate()
  const [category, setCategory] = useState(null)
  const [banners, setBanners] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!categorySlug) return
    setLoading(true)
    setError(null)

    categoriesAPI.getBySlug(categorySlug)
      .then(async res => {
        if (res?.data) {
          setCategory(res.data)
          // Fetch banners for this category
          try {
            const bannerRes = await categoriesAPI.getBanners(res.data.id)
            setBanners(bannerRes.data || [])
          } catch { setBanners([]) }
        } else {
          setError('Category not found')
        }
      })
      .catch(err => setError(err.message || 'Failed to load category'))
      .finally(() => setLoading(false))
  }, [categorySlug])

  if (loading) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFF' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    )
  }

  if (error || !category) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#FFF', gap: 16 }}>
        <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '2rem', fontWeight: 700, color: '#000' }}>Category Not Found</h1>
        <Link to="/" style={{ color: '#CA2A31', fontFamily: "'Inter', sans-serif", textDecoration: 'none' }}>← Back to Home</Link>
      </div>
    )
  }

  const activeSubcategories = (category.subcategories || []).filter(s => s.is_active)
  const activeBanner = banners.find(b => b.is_active) || null

  return (
    <>
      <Helmet>
        <title>{category.name} | Kustom Koats</title>
        <meta name="description" content={category.description || `Shop ${category.name} products at Kustom Koats`} />
      </Helmet>

      <PageBanner pageIdentifier={`category-${categorySlug}`} fallback={activeBanner ? (
        <CategoryHeroBanner banner={activeBanner} categoryName={category.name} />
      ) : (
        <section style={{ background: '#000', minHeight: 320, position: 'relative', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
          {category.image_url && (
            <img src={category.image_url} alt={category.name}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.4 }} />
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.8), rgba(0,0,0,0.3))' }} />
          <div style={{ position: 'relative', zIndex: 2, maxWidth: 1280, margin: '0 auto', padding: '80px 24px 60px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
              <Link to="/" style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8125rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, fontFamily: "'Inter', sans-serif" }}>
                <Home size={12} /> Home
              </Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,0.4)' }} />
              <span style={{ color: '#CA2A31', fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>{category.name}</span>
            </div>
            <p style={{ color: '#CA2A31', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', fontFamily: "'Inter', sans-serif", marginBottom: 10 }}>COLLECTION</p>
            <h1 style={{ color: '#FFF', fontFamily: "'Rajdhani', sans-serif", fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 700, margin: '0 0 16px', lineHeight: 1.1 }}>{category.name}</h1>
            {category.description && (
              <p style={{ color: 'rgba(255,255,255,0.75)', fontFamily: "'Inter', sans-serif", fontSize: '1.0625rem', maxWidth: 560, margin: 0, lineHeight: 1.6 }}>{category.description}</p>
            )}
            <div style={{ marginTop: 12, color: 'rgba(255,255,255,0.4)', fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif" }}>
              {activeSubcategories.length} {activeSubcategories.length === 1 ? 'subcategory' : 'subcategories'}
            </div>
          </div>
        </section>
      )} />

      {/* Breadcrumb under dynamic banner */}
      {activeBanner && (
        <div style={{ background: '#FAFAFA', borderBottom: '1px solid #F0F0F0', padding: '12px 24px' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Link to="/" style={{ color: '#888', fontSize: '0.8125rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, fontFamily: "'Inter', sans-serif" }}>
              <Home size={12} /> Home
            </Link>
            <ChevronRight size={12} style={{ color: '#CCC' }} />
            <span style={{ color: '#CA2A31', fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>{category.name}</span>
          </div>
        </div>
      )}

      {/* Subcategories Grid */}
      <section style={{ background: '#FFF', padding: '60px 24px', maxWidth: 1280, margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        {activeSubcategories.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#F5F5F5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <span style={{ fontSize: '1.75rem' }}>📦</span>
            </div>
            <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.5rem', fontWeight: 700, color: '#000', margin: '0 0 8px' }}>
              Coming Soon
            </h3>
            <p style={{ color: '#888', fontFamily: "'Inter', sans-serif", fontSize: '0.9375rem', margin: '0 0 20px' }}>
              Subcategories for {category.name} are being added.
            </p>
            <Link to="/" style={{ color: '#CA2A31', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none' }}>
              ← Back to Home
            </Link>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 36 }}>
              <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.75rem', fontWeight: 700, color: '#000', margin: '0 0 6px' }}>
                Browse {category.name}
              </h2>
              <p style={{ color: '#888', fontFamily: "'Inter', sans-serif", fontSize: '0.9375rem', margin: 0 }}>
                Select a subcategory to explore products
              </p>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '32px 24px',
            }}>
              {activeSubcategories.map(sub => (
                <Link
                  key={sub.id}
                  to={`/category/${categorySlug}/${sub.slug}`}
                  style={{ textDecoration: 'none', display: 'block' }}
                  className="subcategory-card-link"
                >
                  <div style={{ cursor: 'pointer' }}>
                    {/* Image */}
                    <div style={{ 
                      aspectRatio: '1/1', 
                      background: '#F5F5F5', 
                      overflow: 'hidden', 
                      position: 'relative',
                      borderRadius: '8px',
                      marginBottom: '16px'
                    }}
                    className="subcategory-image-wrapper">
                      {sub.image_url ? (
                        <img src={sub.image_url} alt={sub.name}
                          style={{ 
                            width: '100%', 
                            height: '100%', 
                            objectFit: 'cover', 
                            transition: 'transform 0.5s ease'
                          }}
                          className="subcategory-image"
                          loading="lazy" />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '3rem', opacity: 0.15 }}>🎨</span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div>
                      <h3 style={{ 
                        fontFamily: "'Inter', sans-serif", 
                        fontSize: '1.125rem', 
                        fontWeight: 700, 
                        color: '#000', 
                        margin: '0 0 8px', 
                        lineHeight: 1.4,
                        transition: 'color 0.3s ease'
                      }}
                      className="subcategory-title">
                        {sub.name}
                      </h3>
                      {sub.description && (
                        <p style={{ 
                          color: '#666', 
                          fontFamily: "'Inter', sans-serif", 
                          fontSize: '0.875rem', 
                          margin: '0 0 12px', 
                          lineHeight: 1.5, 
                          display: '-webkit-box', 
                          WebkitLineClamp: 2, 
                          WebkitBoxOrient: 'vertical', 
                          overflow: 'hidden' 
                        }}>
                          {sub.description}
                        </p>
                      )}
                      <div style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: 8, 
                        color: '#CA2A31', 
                        fontSize: '0.875rem', 
                        fontWeight: 600, 
                        fontFamily: "'Inter', sans-serif",
                        transition: 'gap 0.3s ease'
                      }}
                      className="subcategory-link-text">
                        Know More <ArrowRight size={14} />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <style>{`
              .subcategory-card-link:hover .subcategory-image {
                transform: scale(1.1);
              }
              .subcategory-card-link:hover .subcategory-title {
                color: #CA2A31;
              }
              .subcategory-card-link:hover .subcategory-link-text {
                gap: 12px;
              }
            `}</style>
          </>
        )}
      </section>
    </>
  )
}
