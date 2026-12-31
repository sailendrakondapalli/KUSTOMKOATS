import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CarFront,
  Lightbulb,
  Mic2,
  Wrench,
} from 'lucide-react'
import ScrollReveal from '../components/ScrollReveal'
import api from '../services/apiClient'
import {
  createDefaultKustomKulturePage,
  normalizeKustomKulturePage,
} from '../utils/kustomKultureContent'

const SECTION_ICONS = [BookOpen, Mic2, Building2, Wrench, CarFront, Lightbulb, ArrowUpRight]

function ArticleCards({ entries }) {
  const ignoreKeys = new Set(['id', 'gallery', 'image', 'cover_image', 'featured_image'])
  return <div className="mt-7 grid gap-5 md:grid-cols-2">
    {entries.map((entry, index) => {
      const images = [entry.image, entry.cover_image, entry.featured_image, ...(Array.isArray(entry.gallery) ? entry.gallery : [])].filter(Boolean)
      const heading = entry.title || entry.headline || entry.business_name || entry.name || `Entry ${index + 1}`
      const body = entry.body || entry.story || entry.description || entry.summary || entry.instructions || ''
      return <article key={entry.id || index} className="overflow-hidden border border-white/15 bg-white/[0.045]">
        {images[0] && <img src={images[0]} alt={heading} className="h-56 w-full object-cover" />}
        <div className="p-6">
          <h4 className="text-2xl font-bold uppercase text-white" style={{ fontFamily: "'Rajdhani', sans-serif", color: '#FFFFFF' }}>{heading}</h4>
          {(entry.role || entry.guest || entry.owner || entry.author || entry.format || entry.category || entry.date || entry.location) && <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#E35A60]">{[entry.role, entry.guest, entry.owner, entry.author, entry.format, entry.category, entry.date, entry.location].filter(Boolean).join(' · ')}</p>}
          {entry.subtitle && <p className="mt-2 font-semibold text-white/85">{entry.subtitle}</p>}
          {body && <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-white/80">{body}</p>}
          {entry.materials && <p className="mt-4 whitespace-pre-wrap text-xs leading-6 text-white/65"><strong>Tools / Materials:</strong> {entry.materials}</p>}
          {entry.key_takeaways && <div className="mt-4"><p className="text-xs font-bold uppercase tracking-wider text-[#E35A60]">Key takeaways</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/80">{String(entry.key_takeaways).split('\n').filter(Boolean).map((takeaway, i) => <li key={i}>{takeaway}</li>)}</ul></div>}
          {entry.website && <a className="mt-4 inline-block text-xs font-bold uppercase text-[#E35A60] underline" href={entry.website} target="_blank" rel="noreferrer">Visit website</a>}
          {entry.url && <a className="mt-4 inline-block text-xs font-bold uppercase text-[#E35A60] underline" href={entry.url} target="_blank" rel="noreferrer">Watch / Listen</a>}
          {images.length > 1 && <div className="mt-4 grid grid-cols-3 gap-2">{images.slice(1).map((src, i) => <img key={`${src}-${i}`} src={src} alt={`${heading} gallery ${i + 1}`} className="h-20 w-full object-cover" />)}</div>}
          {Object.entries(entry).filter(([key, value]) => !ignoreKeys.has(key) && !['title', 'headline', 'business_name', 'name', 'role', 'guest', 'owner', 'author', 'format', 'category', 'date', 'location', 'subtitle', 'body', 'story', 'description', 'summary', 'instructions', 'materials', 'key_takeaways', 'website', 'url'].includes(key) && typeof value === 'string' && value).map(([key, value]) => <p key={key} className="mt-2 text-sm text-white/75">{value}</p>)}
        </div>
      </article>
    })}
  </div>
}

function SectionContent({ section }) {
  if (section.id === 'how-tos' && section.guide) {
    const guide = section.guide
    return <div className="mt-6">
      {guide.title && <h4 className="text-2xl font-bold uppercase" style={{ fontFamily: "'Rajdhani', sans-serif" }}>{guide.title}</h4>}
      {guide.introduction && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/80">{guide.introduction}</p>}
      {guide.what_youll_need && <div className="mt-5 border-l-2 border-[#CA2A31] pl-4"><h5 className="text-xs font-bold uppercase tracking-wider text-[#E35A60]">What You’ll Need</h5><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/80">{guide.what_youll_need}</p></div>}
      {guide.steps?.length > 0 && <ol className="mt-6 space-y-5">{guide.steps.map((step, index) => <li key={step.id || index} className="border-t border-white/15 pt-5"><h5 className="font-bold uppercase text-white">Step {index + 1}: {step.title || ''}</h5><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/80">{step.instructions || ''}</p>{step.image && <img src={step.image} alt={step.title || `Step ${index + 1}`} className="mt-4 max-h-96 w-full object-cover" />}{step.video && <a href={step.video} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold uppercase text-[#E35A60] underline">Watch step video</a>}</li>)}</ol>}
    </div>
  }
  const key = section.id === 'the-workshop' ? 'projects' : 'items'
  const entries = Array.isArray(section[key]) ? section[key] : []
  return <>
    {section.content && <div className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-white/80 sm:text-base">{section.content}</div>}
    {entries.length > 0 && <ArticleCards entries={entries} />}
    {!section.content && entries.length === 0 && <p className="mt-5 text-sm text-white/65">Content for this section will appear here once it has been added in the admin.</p>}
  </>
}

export default function KustomKultorPage() {
  const [page, setPage] = useState(() => createDefaultKustomKulturePage())
  const [activeSectionId, setActiveSectionId] = useState(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const response = await api.content.getKustomKulturePage()
        if (mounted && response?.data) setPage(normalizeKustomKulturePage(response.data))
      } catch (error) {
        console.error('Error loading Kustom Kulture page:', error)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  const sections = useMemo(() => page.sections.filter(section => section.enabled !== false), [page.sections])
  const activeSection = sections.find(section => section.id === activeSectionId) || sections[0]
  const activeIndex = activeSection ? sections.findIndex(section => section.id === activeSection.id) : -1

  const selectSection = (sectionId, scrollToContent = false) => {
    setActiveSectionId(sectionId)
    if (scrollToContent) {
      window.setTimeout(() => {
        document.getElementById('kulture-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 0)
    }
  }

  return (
    <>
      <Helmet>
        <title>{page.hero_title || 'KUSTOM KULTURE'} | Kustom Koats</title>
        <meta name="description" content={page.hero_subtitle || 'People, craft and ideas from custom automotive culture.'} />
      </Helmet>

      <div className="bg-white text-[#151515]">
        <section className="relative isolate flex min-h-[620px] items-center overflow-hidden bg-[#080808] pt-20 text-white sm:min-h-[680px]">
          {page.hero_image ? (
            <img src={page.hero_image} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          ) : null}
          <div className="absolute inset-0 -z-10" style={{
            background: page.hero_image
              ? 'linear-gradient(90deg, rgba(5,5,5,.96) 0%, rgba(5,5,5,.78) 48%, rgba(5,5,5,.28) 100%), linear-gradient(0deg, rgba(5,5,5,.55), transparent 45%)'
              : 'radial-gradient(ellipse at 78% 50%, rgba(202,42,49,.18), transparent 34%), radial-gradient(ellipse at 80% 100%, rgba(255,255,255,.08), transparent 35%), linear-gradient(115deg, #050505 0%, #111 64%, #080808 100%)',
          }} />
          <div className="absolute right-[-8rem] top-1/2 -z-10 hidden h-[34rem] w-[34rem] -translate-y-1/2 rounded-full border border-white/[0.07] lg:block" />
          <div className="absolute right-[-2rem] top-1/2 -z-10 hidden h-[22rem] w-[22rem] -translate-y-1/2 rounded-full border border-[#CA2A31]/30 lg:block" />

          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-20 sm:px-10 lg:grid-cols-[1.1fr_.9fr] lg:px-16 lg:py-24">
            <div>
              <div className="mb-7 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-white/65 sm:text-xs">
                <span className="h-px w-10 bg-[#CA2A31]" />
                Kustom Koats / Kulture
              </div>
              <h1 className="max-w-4xl text-5xl font-black uppercase leading-[.88] tracking-[-0.05em] text-white sm:text-7xl md:text-8xl" style={{ fontFamily: "'Rajdhani', sans-serif" }}>
                {page.hero_title || 'KUSTOM KULTURE'}
              </h1>
              <p className="mt-6 max-w-xl text-sm font-semibold uppercase tracking-[0.23em] text-white/80 sm:text-base">
                {page.hero_subtitle || 'DRIVEN BY KULTURE.'}
              </p>
              <p className="mt-7 max-w-lg text-sm leading-7 text-white/85 sm:text-base">
                A closer look at the people, builds, businesses and ideas moving custom automotive culture forward.
              </p>
              <a href="#kulture-index" className="mt-9 inline-flex items-center gap-3 border border-white/40 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] transition-colors hover:border-[#CA2A31] hover:bg-[#CA2A31]">
                Explore the Kulture <ArrowDown size={15} />
              </a>
            </div>
            <div className="hidden justify-end lg:flex">
              <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-white/20 text-center xl:h-80 xl:w-80">
                <div className="absolute inset-4 rounded-full border border-[#CA2A31]/50" />
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.34em] text-white/65">Built around</span>
                  <span className="mt-1 block text-5xl font-black tracking-[-0.08em] text-white xl:text-6xl" style={{ fontFamily: "'Rajdhani', sans-serif" }}>KULTURE</span>
                  <span className="mx-auto mt-4 block h-1 w-12 bg-[#CA2A31]" />
                  <span className="mt-4 block text-[9px] font-semibold uppercase tracking-[0.25em] text-white/65">Craft · Community · Custom</span>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </section>

        <section id="kulture-index" className="scroll-mt-20 bg-[#0A0A0A] px-6 py-16 text-white sm:px-10 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-9 flex flex-col justify-between gap-5 border-b border-white/20 pb-7 md:flex-row md:items-end">
              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[#CA2A31]">The Kulture Index</p>
                <h2 className="text-4xl font-bold uppercase leading-none tracking-[-0.035em] text-white sm:text-5xl" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Find your lane.</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-white/80">Seven perspectives on the people, craft and ideas shaping the custom automotive world.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sections.map((section, index) => {
                const Icon = SECTION_ICONS[index % SECTION_ICONS.length]
                const isActive = activeSection?.id === section.id
                return (
                  <ScrollReveal key={section.id}>
                    <button
                      type="button"
                      onClick={() => selectSection(section.id, true)}
                      aria-label={`Open ${section.title} content`}
                      aria-pressed={isActive}
                      className={`group block h-full min-h-52 w-full border p-6 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#CA2A31] sm:p-7 ${isActive ? 'border-[#CA2A31] bg-white/[0.07]' : 'border-white/15 bg-white/[0.025] hover:border-[#CA2A31]/70 hover:bg-white/[0.045]'}`}
                    >
                      <div className="mb-8 flex items-center justify-between">
                        <span className="font-bold text-[#E35A60]" style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.65rem' }}>{String(index + 1).padStart(2, '0')}</span>
                        <Icon className="text-white/65 transition-colors group-hover:text-[#E35A60]" size={19} aria-hidden="true" />
                      </div>
                      <h3 className="text-xl font-bold uppercase leading-tight tracking-[0.03em] text-white" style={{ fontFamily: "'Rajdhani', sans-serif" }}>{section.title}</h3>
                      {section.description && <p className="mt-3 text-sm leading-6 text-white/80">{section.description}</p>}
                      <span className="mt-6 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E35A60]">View section <ArrowRight size={14} /></span>
                    </button>
                  </ScrollReveal>
                )
              })}
            </div>
          </div>
        </section>

        <main id="kulture-content" className="scroll-mt-6 bg-white px-6 py-12 sm:px-10 sm:py-16 lg:px-16">
          <div className="mx-auto max-w-7xl">
            <header className="grid gap-7 border-b border-[#D8D8D8] pb-7 lg:grid-cols-[minmax(280px,.8fr)_1.35fr] lg:items-end lg:gap-10">
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.28em] text-[#CA2A31]">Kustom Kulture</p>
                <h2 className="text-4xl font-black uppercase leading-none tracking-[-0.035em] text-black sm:text-5xl" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Section content</h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-[#666]">Choose a section to view the content added for it.</p>
              </div>

              <nav role="tablist" aria-label="Kustom Kulture sections" className="flex flex-wrap gap-2">
                {sections.map((section, index) => {
                  const isActive = activeSection?.id === section.id
                  return (
                    <button
                      key={section.id}
                      type="button"
                      role="tab"
                      id={`kulture-tab-${index + 1}`}
                      aria-selected={isActive}
                      aria-controls="kulture-section-panel"
                      onClick={() => setActiveSectionId(section.id)}
                      className={`min-h-9 border px-3 py-2 text-[9px] font-bold uppercase tracking-[0.12em] transition-colors focus:outline-none focus:ring-2 focus:ring-[#CA2A31] sm:px-4 sm:text-[10px] ${isActive ? 'border-[#CA2A31] bg-[#CA2A31] text-white' : 'border-[#D3D3D3] bg-white text-[#333] hover:border-[#CA2A31] hover:text-[#CA2A31]'}`}
                    >
                      {section.title}
                    </button>
                  )
                })}
              </nav>
            </header>

            {activeSection ? (
              <section
                key={activeSection.id}
                id="kulture-section-panel"
                role="tabpanel"
                aria-labelledby={`kulture-tab-${activeIndex + 1}`}
                className="relative mt-7 min-h-[280px] overflow-hidden bg-[#101010] px-7 py-10 text-white sm:min-h-[320px] sm:px-10 sm:py-12 lg:px-12"
                tabIndex={0}
              >
                <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 h-56 w-56 rounded-full border border-white/10 sm:-right-2 sm:-top-24 sm:h-64 sm:w-64" />
                <div aria-hidden="true" className="pointer-events-none absolute -right-3 -top-16 h-48 w-48 rounded-full border border-[#CA2A31]/50 sm:right-4 sm:-top-20 sm:h-56 sm:w-56" />
                <div className="relative z-10 max-w-3xl">
                  <span className="mb-5 block h-1 w-11 bg-[#CA2A31]" />
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#E35A60]">Section {String(activeIndex + 1).padStart(2, '0')}</p>
                  <h3 className="text-3xl font-black uppercase leading-tight text-white sm:text-4xl" style={{ fontFamily: "'Rajdhani', sans-serif" }}>{activeSection.title}</h3>
                  {activeSection.description && <p className="mt-4 max-w-2xl text-sm font-semibold leading-7 text-white/85 sm:text-base">{activeSection.description}</p>}
                  <SectionContent section={activeSection} />
                  <div className="mt-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">Kustom Kulture <ArrowUpRight size={13} aria-hidden="true" /></div>
                </div>
              </section>
            ) : (
              <section className="mt-7 flex min-h-[280px] items-center justify-center border border-dashed border-[#D3D3D3] px-6 text-center text-sm text-[#777]">No visible Kustom Kulture sections are available.</section>
            )}
          </div>
        </main>
      </div>
    </>
  )
}
