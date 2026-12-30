import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function PageBanner({ pageIdentifier, fallback = null }) {
  const [banners, setBanners] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  
  // HomePage hero should start from top (no margin)
  const isHomePage = pageIdentifier === 'home'

  useEffect(() => {
    fetchBanners()
  }, [pageIdentifier])

  const fetchBanners = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/page-banners/page/${pageIdentifier}`)
      const data = await response.json()
      if (data.success && data.data?.length > 0) {
        setBanners(data.data)
      }
    } catch (error) {
      console.error('Failed to load banners:', error)
    } finally {
      setLoading(false)
    }
  }

  // Auto-slide
  useEffect(() => {
    if (banners.length <= 1) return
    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % banners.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [banners.length])

  const goToSlide = (index) => {
    setCurrentIndex(index)
  }

  const goToPrevious = () => {
    setCurrentIndex(prev => (prev - 1 + banners.length) % banners.length)
  }

  const goToNext = () => {
    setCurrentIndex(prev => (prev + 1) % banners.length)
  }

  if (loading) {
    if (fallback) return <div style={{ marginTop: isHomePage ? '0' : '80px' }}>{fallback}</div>
    return (
      <div className="relative w-full bg-gray-200 animate-pulse" style={{ marginTop: isHomePage ? '0' : '80px', height: '300px' }} />
    )
  }

  if (banners.length === 0) {
    return fallback ? <div style={{ marginTop: isHomePage ? '0' : '80px' }}>{fallback}</div> : null
  }

  const currentBanner = banners[currentIndex]

  return (
    <div className="relative w-full overflow-hidden bg-black" style={{ marginTop: isHomePage ? '0' : '80px' }}>
      {/* Banner Image Container - full width, preserves aspect ratio */}
      <div className="relative w-full">
        <img 
          src={currentBanner.image_url} 
          alt={currentBanner.title || 'Banner'}
          className="w-full h-auto block"
          style={{ display: 'block', objectFit: 'cover', width: '100%' }}
        />
        
        {/* Overlay for text readability - only if banner has text */}
        {(currentBanner.title || currentBanner.subtitle || currentBanner.link_url) && (
          <div className="absolute inset-0 bg-black/20" />
        )}
        
        {/* Banner Content Overlay */}
        {(currentBanner.title || currentBanner.subtitle || currentBanner.link_url) && (
          <div className="absolute inset-0 z-10 flex items-center justify-center text-center px-4">
            <div className="max-w-4xl">
              {currentBanner.title && (
                <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 drop-shadow-lg">
                  {currentBanner.title}
                </h1>
              )}
              {currentBanner.subtitle && (
                <p className="text-lg md:text-2xl text-white mb-6 drop-shadow-md">
                  {currentBanner.subtitle}
                </p>
              )}
              {currentBanner.link_url && currentBanner.link_text && (
                <Link
                  to={currentBanner.link_url}
                  className="inline-block bg-[#CA2A31] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#A01F25] transition-colors shadow-lg"
                >
                  {currentBanner.link_text}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navigation Arrows */}
      {banners.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/30 hover:bg-white/50 text-white p-2 rounded-full transition-colors backdrop-blur-sm"
            aria-label="Previous banner"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/30 hover:bg-white/50 text-white p-2 rounded-full transition-colors backdrop-blur-sm"
            aria-label="Next banner"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentIndex
                  ? 'bg-white w-8'
                  : 'bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
