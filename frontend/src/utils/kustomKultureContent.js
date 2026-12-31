function emptySectionData(id) {
  if (id === 'featured-stories') return { items: [] }
  if (id === 'kulture-conversations') return { items: [] }
  if (id === 'business-spotlight') return { items: [] }
  if (id === 'the-workshop') return { items: [] }
  if (id === 'automotive-lifestyle') return { items: [] }
  if (id === 'industry-insights') return { items: [] }
  if (id === 'how-tos') return {
    guide: {
      title: '',
      what_youll_need: '',
      introduction: '',
      steps: [],
    },
  }
  return {}
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export const DEFAULT_KUSTOM_KULTURE_PAGE = {
  hero_title: 'KUSTOM KULTURE',
  hero_subtitle: 'DRIVEN BY KULTURE.',
  hero_image: '',
  sections: [
    {
      id: 'featured-stories',
      number: '01',
      title: 'FEATURED STORIES',
      description: 'Interesting people, businesses and industry stories.',
      enabled: true,
    },
    {
      id: 'kulture-conversations',
      number: '02',
      title: 'KULTURE CONVERSATIONS',
      description: 'Interviews, podcasts and video episodes.',
      enabled: true,
    },
    {
      id: 'business-spotlight',
      number: '03',
      title: 'BUSINESS SPOTLIGHT',
      description: 'Discover automotive businesses and manufacturers.',
      enabled: true,
    },
    {
      id: 'the-workshop',
      number: '04',
      title: 'THE WORKSHOP',
      description: 'Craftsmanship, engineering, painting and restoration.',
      enabled: true,
    },
    {
      id: 'automotive-lifestyle',
      number: '05',
      title: 'AUTOMOTIVE LIFESTYLE',
      description: 'Events, collections, travel and enthusiast culture.',
      enabled: true,
    },
    {
      id: 'industry-insights',
      number: '06',
      title: 'INDUSTRY INSIGHTS',
      description: 'Knowledge, trends and entrepreneurship.',
      enabled: true,
    },
    {
      id: 'how-tos',
      number: '07',
      title: "HOW-TO'S",
      description: 'Practical guides, step-by-step tutorials and expert tips from industry professionals.',
      enabled: true,
    },
  ].map(section => ({ ...section, ...emptySectionData(section.id) })),
}

export function createDefaultKustomKulturePage() {
  return {
    ...DEFAULT_KUSTOM_KULTURE_PAGE,
    sections: DEFAULT_KUSTOM_KULTURE_PAGE.sections.map(section => clone(section)),
  }
}

export function normalizeKustomKulturePage(data) {
  const fallback = createDefaultKustomKulturePage()
  if (!data) return fallback

  const sections = Array.isArray(data.sections)
    ? data.sections.map((section, index) => {
        const id = String(section?.id || `section-${index + 1}`)
        const defaults = emptySectionData(id)
        return {
          ...defaults,
          ...(section && typeof section === 'object' ? section : {}),
          id,
          number: String(section?.number || String(index + 1).padStart(2, '0')),
          title: String(section?.title || '').trim(),
          description: String(section?.description || '').trim(),
          content: String(section?.content || ''),
          enabled: section?.enabled !== false,
          ...(Object.prototype.hasOwnProperty.call(defaults, 'items')
            ? { items: Array.isArray(section?.items) ? section.items : [] }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(defaults, 'guide')
            ? {
                guide: {
                  ...defaults.guide,
                  ...(section?.guide && typeof section.guide === 'object' ? section.guide : {}),
                  steps: Array.isArray(section?.guide?.steps) ? section.guide.steps : [],
                },
              }
            : {}),
        }
      })
    : fallback.sections

  return {
    hero_title: String(data.hero_title || fallback.hero_title).trim(),
    hero_subtitle: String(data.hero_subtitle || fallback.hero_subtitle).trim(),
    hero_image: String(data.hero_image || '').trim(),
    sections,
  }
}
