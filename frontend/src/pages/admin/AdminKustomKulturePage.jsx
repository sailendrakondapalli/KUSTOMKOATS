import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import KKAdminLayout from '../../components/admin/KKAdminLayout'
import api from '../../services/apiClient'
import {
  createDefaultKustomKulturePage,
  normalizeKustomKulturePage,
} from '../../utils/kustomKultureContent'

const inputClass = 'w-full rounded-md border border-[#DADADA] bg-white px-3 py-2.5 text-sm text-[#171717] outline-none transition focus:border-[#CA2A31]'
const labelClass = 'mb-1.5 block text-xs font-semibold text-[#454545]'

export default function AdminKustomKulturePage() {
  const [page, setPage] = useState(() => createDefaultKustomKulturePage())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const pageResult = await api.content.getKustomKulturePage()
        if (!mounted) return
        setPage(normalizeKustomKulturePage(pageResult?.data))
        setLoadError('')
      } catch (error) {
        if (!mounted) return
        console.error('Unable to load Kustom Kulture settings:', error)
        setPage(createDefaultKustomKulturePage())
        setLoadError('Saved Kustom Kulture settings could not be loaded. Apply the Kustom Kulture page database migration before saving.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  const updatePageField = (field, value) => setPage(current => ({ ...current, [field]: value }))
  const updateSection = (index, field, value) => setPage(current => ({
    ...current,
    sections: current.sections.map((section, currentIndex) => currentIndex === index
      ? { ...section, [field]: value }
      : section),
  }))

  const moveSection = (index, direction) => setPage(current => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1
    if (nextIndex < 0 || nextIndex >= current.sections.length) return current
    const sections = [...current.sections]
    ;[sections[index], sections[nextIndex]] = [sections[nextIndex], sections[index]]
    return { ...current, sections }
  })

  const addSection = () => {
    if (page.sections.length >= 12) return toast.error('A page can have up to 12 sections')
    setPage(current => ({
      ...current,
      sections: [...current.sections, {
        id: `custom-section-${Date.now().toString(36)}`,
        number: String(current.sections.length + 1).padStart(2, '0'),
        title: '',
        description: '',
        content: '',
        enabled: true,
      }],
    }))
  }

  const removeSection = (index) => setPage(current => ({
    ...current,
    sections: current.sections.filter((_, currentIndex) => currentIndex !== index),
  }))

  const save = async () => {
    if (!page.hero_title.trim()) return toast.error('Enter a hero title before saving')
    if (page.sections.length === 0) return toast.error('Keep at least one section on the page')
    if (page.sections.some(section => !section.title.trim())) return toast.error('Every section needs a title')

    const payload = {
      hero_title: page.hero_title.trim(),
      hero_subtitle: page.hero_subtitle.trim(),
      hero_image: page.hero_image.trim(),
      sections: page.sections.map((section, index) => ({
        ...section,
        number: String(index + 1).padStart(2, '0'),
        title: section.title.trim(),
        description: section.description.trim(),
        content: (section.content || '').trim(),
        enabled: section.enabled !== false,
      })),
    }

    setSaving(true)
    try {
      const response = await api.content.updateKustomKulturePage(payload)
      setPage(normalizeKustomKulturePage(response?.data || payload))
      setLoadError('')
      toast.success('Kustom Kulture page saved')
    } catch (error) {
      console.error('Unable to save Kustom Kulture page:', error)
      toast.error(error.message || 'Could not save Kustom Kulture page')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Helmet><title>Kustom Kulture Page | Admin | Kustom Koats</title></Helmet>
      <KKAdminLayout>
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#CA2A31]">Storefront content</p>
              <h1 className="text-3xl font-bold text-[#151515]" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Kustom Kulture page</h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#777]">Edit the Kustom Kulture hero and the content for each section. Changes appear on the public page after saving.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/kustom-kultor" target="_blank" className="inline-flex items-center gap-2 rounded-md border border-[#D8D8D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#333] hover:border-[#CA2A31] hover:text-[#CA2A31]">
                <ExternalLink size={14} /> View public page
              </Link>
            </div>
          </div>

          {loadError && <div className="mb-5 border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">{loadError}</div>}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center"><span className="h-8 w-8 animate-spin rounded-full border-2 border-[#CA2A31] border-t-transparent" /></div>
          ) : (
            <div className="space-y-5">
              <section className="rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-7">
                <div className="mb-5 flex items-center justify-between border-b border-[#EEEEEE] pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#171717]" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Hero section</h2>
                    <p className="mt-1 text-xs text-[#888]">This is the first thing visitors see on the public Kulture page.</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#999]">01 / Hero</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="kulture-hero-title">Hero title *</label>
                    <input id="kulture-hero-title" className={inputClass} maxLength={90} value={page.hero_title} onChange={event => updatePageField('hero_title', event.target.value)} placeholder="KUSTOM KULTURE" />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="kulture-hero-subtitle">Hero subtitle</label>
                    <input id="kulture-hero-subtitle" className={inputClass} maxLength={160} value={page.hero_subtitle} onChange={event => updatePageField('hero_subtitle', event.target.value)} placeholder="DRIVEN BY KULTURE." />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass} htmlFor="kulture-hero-image">Hero background image URL <span className="font-normal text-[#999]">(optional)</span></label>
                    <input id="kulture-hero-image" className={inputClass} maxLength={2048} value={page.hero_image} onChange={event => updatePageField('hero_image', event.target.value)} placeholder="Paste a publicly accessible image URL" />
                    <p className="mt-1.5 text-[11px] leading-5 text-[#999]">Use a landscape image with the main subject toward the right; the page overlays dark shading to keep the title legible.</p>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-7">
                <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#EEEEEE] pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-[#171717]" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Editorial sections</h2>
                    <p className="mt-1 text-xs text-[#888]">Edit each section’s title, summary, and full content; then reorder or hide sections as needed.</p>
                  </div>
                  <button type="button" onClick={addSection} className="inline-flex items-center justify-center gap-2 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#333]">
                    <Plus size={15} /> Add section
                  </button>
                </div>

                {page.sections.length === 0 ? (
                  <div className="border border-dashed border-[#D5D5D5] px-6 py-10 text-center text-sm text-[#888]">Add at least one section to keep the page useful for visitors.</div>
                ) : (
                  <div className="space-y-4">
                    {page.sections.map((section, index) => (
                      <article key={section.id || index} className={`border ${section.enabled ? 'border-[#E6E6E6]' : 'border-dashed border-[#D0D0D0] bg-[#FAFAFA]'} p-4 sm:p-5`}>
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[#CA2A31]" style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.35rem' }}>{String(index + 1).padStart(2, '0')}</span>
                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#333]">{section.title || 'Untitled section'}</p>
                              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-[#999]">{section.enabled ? 'Visible on public page' : 'Hidden from public page'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button type="button" disabled={index === 0} onClick={() => moveSection(index, 'up')} className="rounded p-2 text-[#777] hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-30" title="Move section up"><ArrowUp size={16} /></button>
                            <button type="button" disabled={index === page.sections.length - 1} onClick={() => moveSection(index, 'down')} className="rounded p-2 text-[#777] hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-30" title="Move section down"><ArrowDown size={16} /></button>
                            <button type="button" onClick={() => updateSection(index, 'enabled', !section.enabled)} className="rounded p-2 text-[#555] hover:bg-[#F3F3F3]" title={section.enabled ? 'Hide section' : 'Show section'}>{section.enabled ? <Eye size={16} /> : <EyeOff size={16} />}</button>
                            <button type="button" onClick={() => removeSection(index)} className="rounded p-2 text-[#CA2A31] hover:bg-[#FFF1F1]" title="Delete section"><Trash2 size={16} /></button>
                          </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <label className={labelClass} htmlFor={`section-title-${index}`}>Section title *</label>
                            <input id={`section-title-${index}`} className={inputClass} maxLength={80} value={section.title} onChange={event => updateSection(index, 'title', event.target.value)} placeholder="FEATURED STORIES" />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelClass} htmlFor={`section-description-${index}`}>Description</label>
                            <textarea id={`section-description-${index}`} className={`${inputClass} resize-y`} rows={2} maxLength={240} value={section.description} onChange={event => updateSection(index, 'description', event.target.value)} placeholder="Short line explaining what belongs in this section" />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelClass} htmlFor={`section-content-${index}`}>Section content</label>
                            <textarea id={`section-content-${index}`} className={`${inputClass} resize-y`} rows={8} maxLength={20000} value={section.content || ''} onChange={event => updateSection(index, 'content', event.target.value)} placeholder="Add the content visitors should see when they open this section" />
                            <p className="mt-1.5 text-[11px] text-[#999]">This content appears on the public Kustom Kulture page under this section. Line breaks are preserved.</p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <div className="sticky bottom-0 flex flex-col-reverse justify-between gap-3 border-t border-[#E5E5E5] bg-[#F5F5F5]/95 py-4 backdrop-blur sm:flex-row sm:items-center">
                <p className="text-xs text-[#888]">{page.sections.filter(section => section.enabled).length} visible section{page.sections.filter(section => section.enabled).length === 1 ? '' : 's'} · {page.sections.length} total</p>
                <button type="button" onClick={save} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-md bg-[#CA2A31] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#a92329] disabled:cursor-wait disabled:opacity-60">
                  <Save size={16} /> {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      </KKAdminLayout>
    </>
  )
}
