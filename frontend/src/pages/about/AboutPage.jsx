import { useEffect, useState } from "react"
import { Helmet } from "react-helmet-async"
import { supabase } from "../../lib/supabase"
import PageBanner from "../../components/PageBanner"

export default function AboutPage() {
  const [storyContent, setStoryContent] = useState(null)
  const [philosophyContent, setPhilosophyContent] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase
        .from('site_pages_content')
        .select('*')
        .eq('page_key', 'our-story')
        .maybeSingle(),
      supabase
        .from('site_pages_content')
        .select('*')
        .eq('page_key', 'our-philosophy')
        .maybeSingle()
    ]).then(([storyRes, philosophyRes]) => {
      if (storyRes.data) {
        setStoryContent({
          title: storyRes.data.hero_title || "OUR STORY",
          subtitle: storyRes.data.hero_subtitle || "The history and vision behind Kustom Koats",
          sections: Array.isArray(storyRes.data.sections) ? storyRes.data.sections : []
        })
      }
      if (philosophyRes.data) {
        setPhilosophyContent({
          title: philosophyRes.data.hero_title || "OUR PHILOSOPHY",
          subtitle: philosophyRes.data.hero_subtitle || "Our values and approach to automotive finishing",
          sections: Array.isArray(philosophyRes.data.sections) ? philosophyRes.data.sections : []
        })
      }
      setLoading(false)
    })
  }, [])

  return (
    <>
      <Helmet>
        <title>About - Kustom Koats</title>
        <meta name="description" content="Learn about Kustom Koats - our story, philosophy, and what makes us the premier choice for automotive pearls and custom finishes" />
      </Helmet>

      <div className="min-h-screen" style={{ background: "#FFFFFF" }}>
        <PageBanner pageIdentifier="about" />

        {/* Our Story Section */}
        {storyContent && (
          <section className="py-20 px-6 lg:px-12 xl:px-20" style={{ background: "#F8F8F8" }}>
            <div className="max-w-7xl mx-auto">
              <div className="max-w-3xl">
                <h2 
                  className="text-3xl md:text-5xl font-bold mb-6"
                  style={{ 
                    fontFamily: "'Bebas Neue', sans-serif",
                    color: '#000000',
                    letterSpacing: '1.5px'
                  }}
                >
                  {storyContent.title}
                </h2>
                <p className="text-lg mb-12" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                  {storyContent.subtitle}
                </p>

                {loading ? (
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse" />
                    <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse" />
                    <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
                  </div>
                ) : storyContent.sections.length > 0 ? (
                  <div className="space-y-12">
                    {storyContent.sections.map((sec, idx) => (
                      <div key={idx}>
                        {sec.heading && (
                          <h3 className="text-2xl md:text-3xl font-bold mb-4"
                            style={{ fontFamily: "'Rajdhani', sans-serif", color: "#000000" }}>
                            {sec.heading}
                          </h3>
                        )}
                        {sec.body && (
                          <p className="text-lg leading-relaxed whitespace-pre-line"
                            style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                            {sec.body}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-lg" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                    Content coming soon.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Our Philosophy Section */}
        {philosophyContent && (
          <section className="py-20 px-6 lg:px-12 xl:px-20" style={{ background: "#FFFFFF" }}>
            <div className="max-w-7xl mx-auto">
              <div className="max-w-3xl">
                <h2 
                  className="text-3xl md:text-5xl font-bold mb-6"
                  style={{ 
                    fontFamily: "'Bebas Neue', sans-serif",
                    color: '#000000',
                    letterSpacing: '1.5px'
                  }}
                >
                  {philosophyContent.title}
                </h2>
                <p className="text-lg mb-12" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                  {philosophyContent.subtitle}
                </p>

                {loading ? (
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-100 rounded w-1/3 animate-pulse" />
                    <div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse" />
                    <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse" />
                  </div>
                ) : philosophyContent.sections.length > 0 ? (
                  <div className="space-y-12">
                    {philosophyContent.sections.map((sec, idx) => (
                      <div key={idx}>
                        {sec.heading && (
                          <h3 className="text-2xl md:text-3xl font-bold mb-4"
                            style={{ fontFamily: "'Rajdhani', sans-serif", color: "#000000" }}>
                            {sec.heading}
                          </h3>
                        )}
                        {sec.body && (
                          <p className="text-lg leading-relaxed whitespace-pre-line"
                            style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                            {sec.body}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-lg" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                    Content coming soon.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Why Kustom Koats Section */}
        <section className="py-20 px-6 lg:px-12 xl:px-20" style={{ background: "#F8F8F8" }}>
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 
                className="text-3xl md:text-5xl font-bold mb-6"
                style={{ 
                  fontFamily: "'Bebas Neue', sans-serif",
                  color: '#000000',
                  letterSpacing: '1.5px'
                }}
              >
                WHY KUSTOM KOATS
              </h2>
              <p className="text-lg max-w-2xl mx-auto" style={{ color: "#666666", fontFamily: "'Inter', sans-serif" }}>
                What makes us the premier choice for automotive pearls
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Column 1 - Spray Gun */}
              <div className="text-center group">
                <div className="mb-6 flex justify-center">
                  <div className="w-24 h-24 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <img 
                      src="/Spray Gun.png" 
                      alt="Premium Application"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 
                  className="text-xl font-bold mb-3"
                  style={{ 
                    fontFamily: "'Rajdhani', sans-serif",
                    color: '#000000'
                  }}
                >
                  Premium Application
                </h3>
                <p 
                  className="text-sm leading-relaxed"
                  style={{ 
                    color: "#666666",
                    fontFamily: "'Inter', sans-serif"
                  }}
                >
                  Professional-grade spray technology ensures flawless, even coverage with every application. Our advanced formulation delivers consistent results.
                </p>
              </div>

              {/* Column 2 - Chameleon */}
              <div className="text-center group">
                <div className="mb-6 flex justify-center">
                  <div className="w-24 h-24 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <img 
                      src="/Chameleone.png" 
                      alt="Color Shifting Magic"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 
                  className="text-xl font-bold mb-3"
                  style={{ 
                    fontFamily: "'Rajdhani', sans-serif",
                    color: '#000000'
                  }}
                >
                  Color Shifting Magic
                </h3>
                <p 
                  className="text-sm leading-relaxed"
                  style={{ 
                    color: "#666666",
                    fontFamily: "'Inter', sans-serif"
                  }}
                >
                  Experience stunning color-shifting effects that transform your vehicle. Our chameleon pearls create mesmerizing visual depth and character.
                </p>
              </div>

              {/* Column 3 - Shield */}
              <div className="text-center group">
                <div className="mb-6 flex justify-center">
                  <div className="w-24 h-24 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <img 
                      src="/Sheild.png" 
                      alt="Superior Protection"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 
                  className="text-xl font-bold mb-3"
                  style={{ 
                    fontFamily: "'Rajdhani', sans-serif",
                    color: '#000000'
                  }}
                >
                  Superior Protection
                </h3>
                <p 
                  className="text-sm leading-relaxed"
                  style={{ 
                    color: "#666666",
                    fontFamily: "'Inter', sans-serif"
                  }}
                >
                  Advanced protective coating shields your vehicle from UV rays, weathering, and environmental damage. Long-lasting durability guaranteed.
                </p>
              </div>

              {/* Column 4 - Globe */}
              <div className="text-center group">
                <div className="mb-6 flex justify-center">
                  <div className="w-24 h-24 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <img 
                      src="/Globe.png" 
                      alt="Global Standards"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 
                  className="text-xl font-bold mb-3"
                  style={{ 
                    fontFamily: "'Rajdhani', sans-serif",
                    color: '#000000'
                  }}
                >
                  Global Standards
                </h3>
                <p 
                  className="text-sm leading-relaxed"
                  style={{ 
                    color: "#666666",
                    fontFamily: "'Inter', sans-serif"
                  }}
                >
                  Meets international quality standards and environmental regulations. Trusted by professionals worldwide for exceptional results.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
