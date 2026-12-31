import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import toast from 'react-hot-toast'
import { getSetting, setSetting } from '../../services/settingsService'
import { cacheFooterContent, FOOTER_CONTENT_DEFAULTS, FOOTER_CONTENT_FIELDS } from '../../config/footerContent'

export default function FooterContentEditor() {
  const [content, setContent] = useState(FOOTER_CONTENT_DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    const loadContent = async () => {
      try {
        const entries = await Promise.all(
          Object.keys(FOOTER_CONTENT_DEFAULTS).map(async key => [key, await getSetting(key)])
        )
        if (!active) return
        const saved = Object.fromEntries(entries)
        const loadedContent = Object.fromEntries(
          Object.entries(FOOTER_CONTENT_DEFAULTS).map(([key, fallback]) => [key, saved[key] ?? fallback])
        )
        setContent(loadedContent)
        cacheFooterContent(loadedContent)
      } catch (error) {
        console.error('Failed to load footer content:', error)
        toast.error('Failed to load footer content')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadContent()
    return () => { active = false }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      for (const key of Object.keys(FOOTER_CONTENT_DEFAULTS)) {
        await setSetting(key, content[key] ?? '')
      }
      cacheFooterContent(content)
      window.dispatchEvent(new Event('footer-content-updated'))
      toast.success('Footer content saved')
    } catch (error) {
      console.error('Failed to save footer content:', error)
      toast.error(error.message || 'Failed to save footer content')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #E0E0E0',
    borderRadius: 7,
    fontSize: '0.875rem',
    fontFamily: "'Inter', sans-serif",
    color: '#000000',
    background: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
  }
  const labelStyle = {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#333333',
    fontFamily: "'Inter', sans-serif",
    marginBottom: 5,
    display: 'block',
  }

  return (
    <section style={{ background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', background: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
        <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#000000', margin: 0, fontFamily: "'Inter', sans-serif" }}>
          Footer text and contact details
        </h2>
        <p style={{ fontSize: '0.75rem', color: '#888888', margin: '5px 0 0', fontFamily: "'Inter', sans-serif" }}>
          The fields start with the current footer text. Changes here also update the existing company contact settings.
        </p>
      </div>
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
          <div style={{ width: 28, height: 28, border: '3px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ padding: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
            {FOOTER_CONTENT_FIELDS.map(field => (
              <div key={field.key} style={field.multiline ? { gridColumn: '1 / -1' } : undefined}>
                <label htmlFor={`footer-content-${field.key}`} style={labelStyle}>{field.label}</label>
                {field.multiline ? (
                  <textarea
                    id={`footer-content-${field.key}`}
                    value={content[field.key] ?? ''}
                    onChange={event => setContent(previous => ({ ...previous, [field.key]: event.target.value }))}
                    rows={field.key === 'company_address' ? 2 : 4}
                    style={{ ...inputStyle, minHeight: 76, resize: 'vertical' }}
                  />
                ) : (
                  <input
                    id={`footer-content-${field.key}`}
                    type={field.type || 'text'}
                    value={content[field.key] ?? ''}
                    onChange={event => setContent(previous => ({ ...previous, [field.key]: event.target.value }))}
                    style={inputStyle}
                  />
                )}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={{ padding: '10px 18px', background: saving ? '#999999' : '#CA2A31', border: 'none', borderRadius: 7, color: '#FFFFFF', fontSize: '0.8125rem', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontFamily: "'Inter', sans-serif" }}
            >
              <Save size={15} /> {saving ? 'Saving...' : 'Save Footer Content'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
