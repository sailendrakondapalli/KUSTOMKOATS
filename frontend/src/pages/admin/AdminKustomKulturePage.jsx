import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Plus, Save, Trash2, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import KKAdminLayout from '../../components/admin/KKAdminLayout'
import api from '../../services/apiClient'
import { uploadToHostinger } from '../../services/ftpUploadService'
import { createDefaultKustomKulturePage, normalizeKustomKulturePage } from '../../utils/kustomKultureContent'

const inputClass = 'w-full rounded-md border border-[#DADADA] bg-white px-3 py-2.5 text-sm text-[#171717] outline-none transition focus:border-[#CA2A31]'
const labelClass = 'mb-1.5 block text-xs font-semibold text-[#454545]'
const fieldDefs = {
  'featured-stories': [
    ['name', 'Person / Story Title'], ['role', 'Role / Tagline'], ['location', 'Location'], ['summary', 'Summary'], ['body', 'Story / Biography', 'textarea'], ['image', 'Portrait / Story Image', 'image'],
  ],
  'kulture-conversations': [
    ['title', 'Conversation Title'], ['guest', 'Guest / Participants'], ['format', 'Format (podcast, interview, video)'], ['date', 'Date'], ['summary', 'Summary'], ['body', 'Conversation Notes / Description', 'textarea'], ['image', 'Cover Image', 'image'], ['url', 'Episode / Video Link'],
  ],
  'business-spotlight': [
    ['business_name', 'Business Name'], ['owner', 'Owner / Founder'], ['story', 'Story / Bio', 'textarea'], ['location', 'Location'], ['website', 'Website Link'], ['cover_image', 'Cover Image', 'image'], ['gallery', 'Gallery Images', 'gallery'],
  ],
  'the-workshop': [
    ['title', 'Project / Step Title'], ['description', 'Description', 'textarea'], ['materials', 'Tools / Materials Used', 'textarea'], ['image', 'Step / Project Image', 'image'],
  ],
  'automotive-lifestyle': [
    ['title', 'Title'], ['subtitle', 'Subtitle'], ['author', 'Author'], ['category', 'Category / Tag'], ['body', 'Article Body', 'textarea'], ['cover_image', 'Cover Image', 'image'], ['gallery', 'Gallery Images', 'gallery'],
  ],
  'industry-insights': [
    ['headline', 'Headline'], ['date', 'Date'], ['author', 'Author'], ['summary', 'Summary / Excerpt', 'textarea'], ['key_takeaways', 'Key Takeaways (one per line)', 'textarea'], ['body', 'Rich Text Body', 'textarea'], ['image', 'Featured Image', 'image'],
  ],
}
const blankItem = (id) => Object.fromEntries((fieldDefs[id] || []).map(([key]) => [key, key === 'gallery' ? [] : '']))

function UploadField({ label, value, onChange, multiple = false, disabled = false }) {
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const upload = async files => {
    const selected = Array.from(files || [])
    if (!selected.length) return
    setUploading(true)
    try {
      const urls = []
      for (const file of selected) urls.push(await uploadToHostinger(file, 'kulture'))
      onChange(multiple ? [...(Array.isArray(value) ? value : []), ...urls] : urls[0])
      toast.success('Image uploaded')
    } catch (error) {
      toast.error(error.message || 'Image upload failed')
    } finally { setUploading(false) }
  }
  const urls = multiple ? (Array.isArray(value) ? value : []) : (value ? [value] : [])
  return <div className="md:col-span-2">
    <label className={labelClass}>{label}</label>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading || disabled} className="inline-flex items-center gap-2 rounded border border-dashed border-[#CCC] px-3 py-2 text-xs font-semibold text-[#555] hover:border-[#CA2A31] disabled:cursor-wait disabled:opacity-60">
        <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload from device'}
      </button>
      <input ref={fileInputRef} aria-label={`Upload ${label}`} type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml" multiple={multiple} disabled={uploading || disabled} onChange={event => { const files = Array.from(event.currentTarget.files || []); event.currentTarget.value = ''; upload(files) }} style={{ position: 'fixed', left: '-10000px', top: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />
      <span className="text-[11px] text-[#999]">JPG, PNG, GIF, WebP or SVG · max 10 MB per image</span>
    </div>
    {urls.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{urls.map((url, index) => <div key={`${url}-${index}`} className="relative">
      <img src={url} alt={`${label} ${index + 1}`} className="h-20 w-28 rounded border object-cover" />
      <button type="button" className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-[#CA2A31] shadow" title="Remove image" onClick={() => onChange(multiple ? urls.filter((_, i) => i !== index) : '')}><Trash2 size={13} /></button>
    </div>)}</div>}
    <input className={`${inputClass} mt-2`} value={multiple ? urls.join('\n') : (value || '')} onChange={event => onChange(multiple ? event.target.value.split(/\n/).map(v => v.trim()).filter(Boolean) : event.target.value)} placeholder={multiple ? 'Optional: paste image URLs, one per line' : 'Or paste a public image URL'} />
  </div>
}

function Field({ field, item, onChange }) {
  const [key, label, type] = field
  if (type === 'image' || type === 'gallery') return <UploadField key={key} label={label} value={item[key]} multiple={type === 'gallery'} onChange={value => onChange(key, value)} />
  return <div className={type === 'textarea' ? 'md:col-span-2' : ''}>
    <label className={labelClass}>{label}</label>
    {type === 'textarea'
      ? <textarea className={`${inputClass} resize-y`} rows={key === 'body' ? 7 : 3} value={item[key] || ''} onChange={event => onChange(key, event.target.value)} />
      : <input className={inputClass} value={item[key] || ''} onChange={event => onChange(key, event.target.value)} />}
  </div>
}

function ItemList({ title, items, fields, onAdd, onChange, onRemove, addLabel }) {
  return <div className="space-y-4">
    <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-[#222]">{title}</h3><button type="button" onClick={onAdd} className="inline-flex items-center gap-2 rounded bg-[#171717] px-3 py-2 text-xs font-semibold text-white"><Plus size={14} />{addLabel}</button></div>
    {!items.length && <p className="border border-dashed border-[#DDD] p-5 text-center text-xs text-[#888]">No entries yet. Use “{addLabel}” to add one.</p>}
    {items.map((item, index) => <article key={item.id || index} className="border border-[#E5E5E5] p-4">
      <div className="mb-4 flex items-center justify-between"><h4 className="text-xs font-bold uppercase tracking-wide text-[#CA2A31]">{title} {index + 1}</h4><button type="button" onClick={() => onRemove(index)} className="rounded p-2 text-[#CA2A31] hover:bg-[#FFF1F1]" title={`Remove ${title.toLowerCase()}`}><Trash2 size={15} /></button></div>
      <div className="grid gap-4 md:grid-cols-2">{fields.map(field => <Field key={field[0]} field={field} item={item} onChange={(key, value) => onChange(index, key, value)} />)}</div>
    </article>)}
  </div>
}

export default function AdminKustomKulturePage() {
  const [page, setPage] = useState(() => createDefaultKustomKulturePage())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let mounted = true
    api.content.getKustomKulturePage().then(result => {
      if (mounted) { setPage(normalizeKustomKulturePage(result?.data)); setLoadError('') }
    }).catch(error => {
      if (!mounted) return
      console.error('Unable to load Kustom Kulture settings:', error)
      setPage(createDefaultKustomKulturePage())
      setLoadError('Saved Kustom Kulture settings could not be loaded. Apply the Kustom Kulture page database migration before saving.')
    }).finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  const updatePageField = (field, value) => setPage(current => ({ ...current, [field]: value }))
  const updateSection = (index, field, value) => setPage(current => ({ ...current, sections: current.sections.map((s, i) => i === index ? { ...s, [field]: value } : s) }))
  const updateItems = (index, field, fn) => setPage(current => ({ ...current, sections: current.sections.map((s, i) => i === index ? { ...s, [field]: fn(s[field] || []) } : s) }))
  const moveSection = (index, direction) => setPage(current => {
    const next = index + (direction === 'up' ? -1 : 1)
    if (next < 0 || next >= current.sections.length) return current
    const sections = [...current.sections]; [sections[index], sections[next]] = [sections[next], sections[index]]
    return { ...current, sections }
  })
  const addSection = () => {
    if (page.sections.length >= 12) return toast.error('A page can have up to 12 sections')
    setPage(current => ({ ...current, sections: [...current.sections, { id: `custom-section-${Date.now().toString(36)}`, number: String(current.sections.length + 1).padStart(2, '0'), title: '', description: '', content: '', enabled: true }] }))
  }
  const removeSection = index => setPage(current => ({ ...current, sections: current.sections.filter((_, i) => i !== index) }))

  const save = async () => {
    if (!page.hero_title.trim()) return toast.error('Enter a hero title before saving')
    if (!page.sections.length) return toast.error('Keep at least one section on the page')
    if (page.sections.some(section => !section.title.trim())) return toast.error('Every section needs a title')
    const payload = { hero_title: page.hero_title.trim(), hero_subtitle: page.hero_subtitle.trim(), hero_image: page.hero_image.trim(), sections: page.sections.map((section, index) => ({ ...section, number: String(index + 1).padStart(2, '0'), title: section.title.trim(), description: section.description.trim(), content: (section.content || '').trim(), enabled: section.enabled !== false })) }
    setSaving(true)
    try {
      const response = await api.content.updateKustomKulturePage(payload)
      setPage(normalizeKustomKulturePage(response?.data || payload)); setLoadError(''); toast.success('Kustom Kulture page saved')
    } catch (error) { console.error('Unable to save Kustom Kulture page:', error); toast.error(error.message || 'Could not save Kustom Kulture page') }
    finally { setSaving(false) }
  }

  const addEntry = (sectionIndex, listKey, sectionId) => updateItems(sectionIndex, listKey, items => [...items, { id: `${sectionId}-${Date.now().toString(36)}`, ...blankItem(sectionId) }])
  const updateEntry = (sectionIndex, listKey, entryIndex, key, value) => updateItems(sectionIndex, listKey, items => items.map((item, i) => i === entryIndex ? { ...item, [key]: value } : item))
  const removeEntry = (sectionIndex, listKey, entryIndex) => updateItems(sectionIndex, listKey, items => items.filter((_, i) => i !== entryIndex))
  const updateGuide = (sectionIndex, key, value) => setPage(current => ({ ...current, sections: current.sections.map((s, i) => i === sectionIndex ? { ...s, guide: { ...(s.guide || {}), [key]: value } } : s) }))

  return <>
    <Helmet><title>Kustom Kulture Page | Admin | Kustom Koats</title></Helmet>
    <KKAdminLayout><div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#CA2A31]">Storefront content</p><h1 className="text-3xl font-bold text-[#151515]" style={{ fontFamily: "'Rajdhani', sans-serif" }}>Kustom Kulture page</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-[#777]">Edit the hero and structured content for all seven sections. Images uploaded here are stored and used on the public page.</p></div><Link to="/kustom-kultor" target="_blank" className="inline-flex items-center gap-2 rounded-md border border-[#D8D8D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#333]"><ExternalLink size={14} /> View public page</Link></div>
      {loadError && <div className="mb-5 border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">{loadError}</div>}
      {loading ? <div className="flex min-h-64 items-center justify-center"><span className="h-8 w-8 animate-spin rounded-full border-2 border-[#CA2A31] border-t-transparent" /></div> : <div className="space-y-5">
        <section className="rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-7"><div className="mb-5 border-b border-[#EEE] pb-4"><h2 className="text-lg font-bold">Hero section</h2><p className="mt-1 text-xs text-[#888]">The first thing visitors see.</p></div><div className="grid gap-4 md:grid-cols-2">
          <div><label className={labelClass}>Hero title *</label><input className={inputClass} maxLength={90} value={page.hero_title} onChange={e => updatePageField('hero_title', e.target.value)} /></div><div><label className={labelClass}>Hero subtitle</label><input className={inputClass} maxLength={160} value={page.hero_subtitle} onChange={e => updatePageField('hero_subtitle', e.target.value)} /></div><div className="md:col-span-2"><label className={labelClass}>Hero background image URL</label><input className={inputClass} value={page.hero_image} onChange={e => updatePageField('hero_image', e.target.value)} placeholder="Paste a publicly accessible image URL" /></div>
        </div></section>
        <section className="rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-7"><div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#EEE] pb-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-bold">Editorial sections</h2><p className="mt-1 text-xs text-[#888]">Each section has an editor suited to its content type. Add entries and upload images from your device.</p></div><button type="button" onClick={addSection} className="inline-flex items-center justify-center gap-2 rounded-md bg-[#171717] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={15} /> Add section</button></div>
          <div className="space-y-4">{page.sections.map((section, index) => {
            const id = section.id
            const repeatableId = ['featured-stories', 'kulture-conversations', 'business-spotlight', 'the-workshop', 'automotive-lifestyle', 'industry-insights'].includes(id)
            const listKey = id === 'the-workshop' ? 'projects' : 'items'
            const listItems = section[listKey] || []
            const fields = fieldDefs[id] || []
            return <article key={section.id || index} className={`border ${section.enabled ? 'border-[#E6E6E6]' : 'border-dashed border-[#D0D0D0] bg-[#FAFAFA]'} p-4 sm:p-5`}>
              <div className="mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="font-bold text-[#CA2A31]" style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.35rem' }}>{String(index + 1).padStart(2, '0')}</span><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#333]">{section.title || 'Untitled section'}</p><p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-[#999]">{section.enabled ? 'Visible on public page' : 'Hidden from public page'}</p></div></div><div className="flex items-center gap-1"><button type="button" disabled={!index} onClick={() => moveSection(index, 'up')} className="rounded p-2 text-[#777] disabled:opacity-30" title="Move up"><ArrowUp size={16} /></button><button type="button" disabled={index === page.sections.length - 1} onClick={() => moveSection(index, 'down')} className="rounded p-2 text-[#777] disabled:opacity-30" title="Move down"><ArrowDown size={16} /></button><button type="button" onClick={() => updateSection(index, 'enabled', !section.enabled)} className="rounded p-2 text-[#555]" title="Toggle visibility">{section.enabled ? <Eye size={16} /> : <EyeOff size={16} />}</button><button type="button" onClick={() => removeSection(index)} className="rounded p-2 text-[#CA2A31]" title="Delete section"><Trash2 size={16} /></button></div></div>
              <div className="mb-5 grid gap-4 border-b border-[#EEE] pb-5 md:grid-cols-2"><div><label className={labelClass}>Section title *</label><input className={inputClass} maxLength={80} value={section.title} onChange={e => updateSection(index, 'title', e.target.value)} /></div><div className="md:col-span-2"><label className={labelClass}>Description</label><textarea className={`${inputClass} resize-y`} rows={2} maxLength={240} value={section.description} onChange={e => updateSection(index, 'description', e.target.value)} /></div></div>
              {repeatableId ? <ItemList title={id === 'the-workshop' ? 'Project cards / build steps' : id === 'featured-stories' ? 'Stories' : id === 'kulture-conversations' ? 'Conversations' : id === 'business-spotlight' ? 'Business profiles' : id === 'automotive-lifestyle' ? 'Articles' : 'Insight articles'} items={listItems} fields={fields} addLabel={id === 'featured-stories' ? 'Add Story' : id === 'kulture-conversations' ? 'Add Conversation' : id === 'business-spotlight' ? 'Add Spotlight' : id === 'the-workshop' ? 'Add Project / Step' : 'Add Article'} onAdd={() => addEntry(index, listKey, id)} onChange={(entryIndex, key, value) => updateEntry(index, listKey, entryIndex, key, value)} onRemove={entryIndex => removeEntry(index, listKey, entryIndex)} /> : id === 'how-tos' ? <div className="space-y-5"><div><label className={labelClass}>Guide title</label><input className={inputClass} value={section.guide?.title || ''} onChange={e => updateGuide(index, 'title', e.target.value)} /></div><div><label className={labelClass}>What You’ll Need</label><textarea className={`${inputClass} resize-y`} rows={3} value={section.guide?.what_youll_need || ''} onChange={e => updateGuide(index, 'what_youll_need', e.target.value)} placeholder="Tools, materials, equipment — one per line" /></div><div><label className={labelClass}>Introduction</label><textarea className={`${inputClass} resize-y`} rows={3} value={section.guide?.introduction || ''} onChange={e => updateGuide(index, 'introduction', e.target.value)} /></div><ItemList title="Guide steps" items={section.guide?.steps || []} fields={ [['title', 'Step Title'], ['instructions', 'Instructions', 'textarea'], ['image', 'Step Image', 'image'], ['video', 'Optional Video URL']] } addLabel="Add Step" onAdd={() => updateGuide(index, 'steps', [...(section.guide?.steps || []), { title: '', instructions: '', image: '', video: '' }])} onChange={(stepIndex, key, value) => updateGuide(index, 'steps', (section.guide?.steps || []).map((step, i) => i === stepIndex ? { ...step, [key]: value } : step))} onRemove={stepIndex => updateGuide(index, 'steps', (section.guide?.steps || []).filter((_, i) => i !== stepIndex))} /></div> : <div><label className={labelClass}>Section content</label><textarea className={`${inputClass} resize-y`} rows={7} value={section.content || ''} onChange={e => updateSection(index, 'content', e.target.value)} /></div>}
            </article>
          })}</div>
        </section>
        <div className="sticky bottom-0 flex flex-col-reverse justify-between gap-3 border-t border-[#E5E5E5] bg-[#F5F5F5]/95 py-4 backdrop-blur sm:flex-row sm:items-center"><p className="text-xs text-[#888]">{page.sections.filter(s => s.enabled).length} visible section{page.sections.filter(s => s.enabled).length === 1 ? '' : 's'} · {page.sections.length} total</p><button type="button" onClick={save} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-md bg-[#CA2A31] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"><Save size={16} />{saving ? 'Saving…' : 'Save changes'}</button></div>
      </div>}
    </div></KKAdminLayout>
  </>
}
