import { useState, useEffect, useRef } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import {
  Plus, Edit2, Trash2, Save, X, Search,
  Package, ShoppingBag, Tag, Users, TrendingUp,
  Image as ImageIcon, Upload, ChevronDown, GripVertical,
  DollarSign, AlertCircle, CheckCircle, BarChart2
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { productsAPI, subcategoriesAPI, categoriesAPI } from '../../services/apiClient'
import { getSetting } from '../../services/settingsService'
import { uploadToHostinger } from '../../services/ftpUploadService'
import KKAdminLayout from '../../components/admin/KKAdminLayout'
import TechnicalBarEditor from '../../components/admin/TechnicalBarEditor'
import toast from 'react-hot-toast'

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const CATEGORIES_DEFAULT = ['Xtreme Kolorz', 'Xtreme Wrap', 'Accessories', 'Wholesale']

const emptyProduct = () => ({
  name: '', description: '', price: '', original_price: '',
  wholesale_price: '', dealer_price: '',
  category: 'Xtreme Kolorz', subcategory_id: '', subcategory: '',
  stock: 10, custom_id: '',
  images: [], tags: [], size: '',
  sku: '', brand: '', colour: '', finish: '',
  gtin_ean: '', internal_barcode: '', barcode_type: 'Code 128',
  mrp: '', status: 'Active',
  hsn_code: '32089090',
  display_product_id: '',
  techBars: [],
  techSpecs: [],
  techDetailsTitle: '',
  techDetailsDescription: '',
  usageSteps: [],
  numSteps: 0,
})

const emptyBar  = () => ({ title: '', labels: ['', '', ''], selected_value: '' })
const emptySpec = () => ({ spec_name: '', spec_value: '' })

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color = '#CA2A31' }) {
  return (
    <div style={{
      background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12,
      padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 10, flexShrink: 0,
        background: `${color}14`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={22} style={{ color }} />
      </div>
      <div>
        <p style={{ color: '#999999', fontSize: '0.75rem', fontFamily: "'Inter', sans-serif", marginBottom: 2 }}>{label}</p>
        <p style={{ color: '#000000', fontSize: '1.5rem', fontWeight: 700, fontFamily: "'Inter', sans-serif", lineHeight: 1 }}>{value}</p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// DASHBOARD TAB
// ─────────────────────────────────────────────
function DashboardTab({ products, orders }) {
  const totalRevenue = orders
    .filter(o => o.payment_status === 'paid')
    .reduce((s, o) => s + Number(o.total_amount || 0), 0)
  const pendingOrders = orders.filter(o =>
    ['pending', 'confirmed', 'processing'].includes(o.order_status)
  ).length
  const lowStock = products.filter(p => (p.stock || 0) < 10).length

  return (
    <div>
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package}    label="Total Products" value={products.length} color="#CA2A31" />
        <StatCard icon={ShoppingBag} label="Pending Orders" value={pendingOrders}   color="#F59E0B" />
        <StatCard icon={DollarSign} label="Total Revenue"  value={`₹${totalRevenue.toLocaleString('en-IN')}`} color="#10B981" />
        <StatCard icon={AlertCircle} label="Low Stock"     value={lowStock}         color="#EF4444" />
      </div>

      {/* Recent Orders */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F0F0F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: '0.9375rem', fontFamily: "'Inter', sans-serif", color: '#000000' }}>
            Recent Orders
          </span>
          <Link to="/admin/orders" style={{ fontSize: '0.8125rem', color: '#CA2A31', textDecoration: 'none', fontFamily: "'Inter', sans-serif", fontWeight: 500 }}>
            View all →
          </Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#FAFAFA' }}>
                {['Order ID', 'Amount', 'Status', 'Date'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase', borderBottom: '1px solid #F0F0F0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 8).map(order => (
                <tr key={order.id} style={{ borderBottom: '1px solid #F8F8F8' }}>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', fontWeight: 600, color: '#000000', fontFamily: "'Inter', sans-serif" }}>
                    {order.display_order_id || order.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', fontWeight: 700, color: '#000000', fontFamily: "'Inter', sans-serif" }}>
                    ₹{Number(order.total_amount || 0).toLocaleString('en-IN')}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <StatusBadge status={order.order_status} />
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#666666', fontFamily: "'Inter', sans-serif" }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: '#999999', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low stock */}
      {lowStock > 0 && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #F0F0F0' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9375rem', fontFamily: "'Inter', sans-serif", color: '#000000' }}>
              Low Stock Alert
            </span>
          </div>
          <div style={{ padding: '8px 0' }}>
            {products.filter(p => (p.stock || 0) < 10).slice(0, 6).map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderBottom: '1px solid #F8F8F8' }}>
                {p.images?.[0] && <img src={p.images[0]} alt="" style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover', flexShrink: 0, border: '1px solid #E5E5E5' }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#000000', fontFamily: "'Inter', sans-serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                  <p style={{ fontSize: '0.75rem', color: '#999999', fontFamily: "'Inter', sans-serif" }}>{p.category}</p>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: p.stock === 0 ? '#EF4444' : '#F59E0B', background: p.stock === 0 ? '#FEF2F2' : '#FFFBEB', padding: '2px 10px', borderRadius: 999, fontFamily: "'Inter', sans-serif" }}>
                  {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    pending:    { bg: '#FFFBEB', color: '#D97706' },
    confirmed:  { bg: '#EFF6FF', color: '#2563EB' },
    processing: { bg: '#F5F3FF', color: '#7C3AED' },
    shipped:    { bg: '#F0FDF4', color: '#16A34A' },
    delivered:  { bg: '#F0FDF4', color: '#15803D' },
    cancelled:  { bg: '#FEF2F2', color: '#DC2626' },
    paid:       { bg: '#F0FDF4', color: '#16A34A' },
    failed:     { bg: '#FEF2F2', color: '#DC2626' },
  }
  const s = map[status] || { bg: '#F5F5F5', color: '#666666' }
  return (
    <span style={{ fontSize: '0.6875rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: s.bg, color: s.color, fontFamily: "'Inter', sans-serif", textTransform: 'capitalize' }}>
      {status || '—'}
    </span>
  )
}

// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// TECHNICAL DETAILS EDITOR (inside product form)
// ─────────────────────────────────────────────
function TechDetailsEditor({ techBars, techSpecs, techDetailsTitle, techDetailsDescription, onChange }) {
  const updateBar = (i, field, val) => {
    const updated = techBars.map((b, idx) => idx === i ? { ...b, [field]: val } : b)
    onChange('techBars', updated)
  }
  const updateBarLabel = (barIdx, labelIdx, val) => {
    const updated = techBars.map((b, i) => {
      if (i !== barIdx) return b
      const labels = [...(b.labels || [])]
      labels[labelIdx] = val
      // If selected_value no longer exists in labels, reset it
      const newSelected = labels.includes(b.selected_value) ? b.selected_value : ''
      return { ...b, labels, selected_value: newSelected }
    })
    onChange('techBars', updated)
  }
  const addBarLabel = (barIdx) => {
    const updated = techBars.map((b, i) =>
      i === barIdx ? { ...b, labels: [...(b.labels || []), ''] } : b
    )
    onChange('techBars', updated)
  }
  const removeBarLabel = (barIdx, labelIdx) => {
    const updated = techBars.map((b, i) => {
      if (i !== barIdx) return b
      const labels = (b.labels || []).filter((_, li) => li !== labelIdx)
      const newSelected = labels.includes(b.selected_value) ? b.selected_value : (labels[0] || '')
      return { ...b, labels, selected_value: newSelected }
    })
    onChange('techBars', updated)
  }
  const removeBar = (i) => onChange('techBars', techBars.filter((_, idx) => idx !== i))
  const updateSpec = (i, field, val) => {
    const updated = techSpecs.map((s, idx) => idx === i ? { ...s, [field]: val } : s)
    onChange('techSpecs', updated)
  }
  const removeSpec = (i) => onChange('techSpecs', techSpecs.filter((_, idx) => idx !== i))

  const S = {
    label:   { fontSize: '0.75rem', fontWeight: 600, color: '#333333', fontFamily: "'Inter', sans-serif", marginBottom: 4, display: 'block' },
    input:   { width: '100%', padding: '8px 12px', border: '1px solid #E0E0E0', borderRadius: 6, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", color: '#000000', background: '#FFFFFF', outline: 'none', boxSizing: 'border-box' },
    secHead: { fontSize: '0.875rem', fontWeight: 700, color: '#000000', fontFamily: "'Inter', sans-serif", marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 },
    hint:    { fontSize: '0.6875rem', color: '#999999', fontWeight: 400 },
    // Bar cards: first bar (index 0) is square-cornered and not scrollable.
    // All other bars are rounded and horizontally scrollable, with a fixed red→black gradient.
    cardFirst: { background: '#FAFAFA', border: '1px solid #EBEBEB', borderRadius: 0, padding: '14px 16px', marginBottom: 10, position: 'relative', overflow: 'visible' },
    cardOther: { background: '#FAFAFA', border: '1px solid #EBEBEB', borderRadius: 10, padding: '14px 16px', marginBottom: 10, position: 'relative', overflowX: 'auto', maxWidth: '100%' },
    delBtn:  { position: 'absolute', top: 10, right: 10, background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: 4, borderRadius: 4 },
    addBtn:  { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: '1px dashed #CCCCCC', borderRadius: 6, background: 'transparent', cursor: 'pointer', fontSize: '0.8125rem', color: '#666666', fontFamily: "'Inter', sans-serif" },
  }

  // Bars after the first one always show a red→black mixed gradient track
  const RED_BLACK_GRADIENT = 'linear-gradient(to right, #CA2A31, #000000)'

  return (
    <div>
      {/* ── Technical Bars ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ marginBottom: 14 }}>
          <div style={S.secHead}>
            Interactive Technical Bars
            <span style={S.hint}>(e.g. Color Vibe, Color Type)</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#888888', fontFamily: "'Inter', sans-serif", margin: 0 }}>
            Set the title and labels. Then drag the slider to pick the selected value.
          </p>
        </div>

        {techBars.map((bar, bi) => {
          const isFirstBar = bi === 0
          return (
          <div key={bi} style={isFirstBar ? S.cardFirst : S.cardOther}>
            <button style={S.delBtn} type="button" onClick={() => removeBar(bi)} title="Remove bar">
              <X size={14} />
            </button>

            {/* Title */}
            <div style={{ marginBottom: 10, paddingRight: 28 }}>
              <label style={S.label}>Bar Title</label>
              <input
                style={{ ...S.input, fontSize: '0.6875rem' }}
                value={bar.title}
                onChange={e => updateBar(bi, 'title', e.target.value)}
                placeholder="e.g. Color Vibe"
              />
            </div>

            {/* Labels row */}
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Labels <span style={S.hint}>(left → right)</span></label>
              <div style={{ display: 'flex', flexWrap: isFirstBar ? 'wrap' : 'nowrap', gap: 6, alignItems: 'center', overflowX: isFirstBar ? 'visible' : 'auto', paddingBottom: isFirstBar ? 0 : 4 }}>
                {(bar.labels || []).map((lbl, li) => (
                  <div key={li} style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                    <input
                      style={{ ...S.input, width: 90, padding: '6px 10px' }}
                      value={lbl}
                      onChange={e => updateBarLabel(bi, li, e.target.value)}
                      placeholder={`Label ${li + 1}`}
                    />
                    {(bar.labels || []).length > 2 && (
                      <button type="button" onClick={() => removeBarLabel(bi, li)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: 2 }}>
                        <X size={11} />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" style={{ ...S.addBtn, padding: '5px 10px', fontSize: '0.75rem', flexShrink: 0 }}
                  onClick={() => addBarLabel(bi)}>
                  <Plus size={11} /> Add
                </button>
              </div>
            </div>

            {/* Live draggable preview */}
            {bar.title && (bar.labels || []).filter(Boolean).length >= 2 ? (
              isFirstBar ? (
                <div>
                  <label style={{ ...S.label, marginBottom: 8 }}>
                    Preview:
                  </label>
                  <TechnicalBarEditor
                    title={bar.title}
                    labels={(bar.labels || []).filter(Boolean)}
                    selectedValue={bar.selected_value}
                    onChange={val => updateBar(bi, 'selected_value', val)}
                    readOnly
                  />
                </div>
              ) : (
                <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
                  <label style={{ ...S.label, marginBottom: 8 }}>
                    Drag to set selected value:
                  </label>
                  <div style={{ minWidth: 320 }}>
                    <TechnicalBarEditor
                      title={bar.title}
                      labels={(bar.labels || []).filter(Boolean)}
                      selectedValue={bar.selected_value}
                      onChange={val => updateBar(bi, 'selected_value', val)}
                      gradientOverride={RED_BLACK_GRADIENT}
                    />
                  </div>
                </div>
              )
            ) : (
              <div style={{ padding: '10px 12px', background: '#F5F5F5', borderRadius: 7, fontSize: '0.75rem', color: '#AAAAAA', fontFamily: "'Inter', sans-serif" }}>
                Fill in title + at least 2 labels to see the draggable preview
              </div>
            )}
          </div>
          )
        })}

        <button type="button" style={S.addBtn}
          onClick={() => onChange('techBars', [...techBars, emptyBar()])}>
          <Plus size={14} /> Add Technical Bar
        </button>

        {/* Title + Description shown after all bars, for the Technical Details section as a whole */}
        <div style={{ marginTop: 16 }}>
          <label style={S.label}>Section Title <span style={S.hint}>(shown after the bars)</span></label>
          <input
            style={S.input}
            value={techDetailsTitle || ''}
            onChange={e => onChange('techDetailsTitle', e.target.value)}
            placeholder="e.g. Why It Performs"
          />
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={S.label}>Section Description</label>
          <textarea
            style={{ ...S.input, resize: 'vertical', minHeight: 70 }}
            value={techDetailsDescription || ''}
            onChange={e => onChange('techDetailsDescription', e.target.value)}
            placeholder="Extra context or summary shown below the technical bars..."
          />
        </div>
      </div>

      {/* ── Technical Specs ── */}
      <div>
        <div style={{ marginBottom: 14 }}>
          <div style={S.secHead}>
            Technical Specifications
            <span style={S.hint}>(e.g. Paint Type, HVLP Tip Size)</span>
          </div>
        </div>

        {techSpecs.map((spec, si) => (
          <div key={si} style={{ ...S.card, padding: '10px 16px' }}>
            <button style={S.delBtn} type="button" onClick={() => removeSpec(si)}><X size={14} /></button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10, paddingRight: 28 }}>
              <div>
                <label style={S.label}>Spec Name</label>
                <input style={S.input} value={spec.spec_name}
                  onChange={e => updateSpec(si, 'spec_name', e.target.value)}
                  placeholder="e.g. Paint Type" />
              </div>
              <div>
                <label style={S.label}>Value</label>
                <input style={S.input} value={spec.spec_value}
                  onChange={e => updateSpec(si, 'spec_value', e.target.value)}
                  placeholder="e.g. Peelable Paint" />
              </div>
            </div>
          </div>
        ))}

        <button type="button" style={S.addBtn}
          onClick={() => onChange('techSpecs', [...techSpecs, emptySpec()])}>
          <Plus size={14} /> Add Specification
        </button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// USAGE STEPS EDITOR (inside product form)
// ─────────────────────────────────────────────
function UsageStepsEditor({ usageSteps, numSteps, onChange }) {
  const S = {
    secHead: { fontSize: '0.9375rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 },
    hint: { fontSize: '0.75rem', fontWeight: 400, color: '#999' },
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
    card: { background: '#FAFAFA', border: '1px solid #F0F0F0', borderRadius: 10, padding: '14px 16px', marginBottom: 10, position: 'relative' },
  }

  const handleNumStepsChange = (e) => {
    const num = parseInt(e.target.value) || 0
    onChange('numSteps', num)
    
    // Create or trim the steps array based on the selected number
    if (num > 0) {
      const newSteps = []
      for (let i = 0; i < num; i++) {
        newSteps.push(usageSteps[i] || { step: i + 1, description: '' })
      }
      onChange('usageSteps', newSteps)
    } else {
      onChange('usageSteps', [])
    }
  }

  const updateStep = (index, description) => {
    const updated = usageSteps.map((s, i) => 
      i === index ? { ...s, description } : s
    )
    onChange('usageSteps', updated)
  }

  return (
    <div style={{ marginTop: 24 }}>
      <div style={S.secHead}>
        📋 How to Use This Product
        <span style={S.hint}>(Step-by-step usage instructions)</span>
      </div>
      <p style={{ fontSize: '0.8125rem', color: '#666', marginBottom: 16, fontFamily: "'Inter', sans-serif" }}>
        Add clear instructions to help customers use this product effectively. Steps will be displayed on the product detail page.
      </p>

      {/* Number of Steps Selector */}
      <div style={{ marginBottom: 16 }}>
        <label style={S.label}>Number of Steps (2-15)</label>
        <select 
          style={{ ...S.input, width: 'auto', minWidth: 180 }}
          value={numSteps}
          onChange={handleNumStepsChange}
        >
          <option value={0}>No usage instructions</option>
          {Array.from({ length: 14 }, (_, i) => i + 2).map(n => (
            <option key={n} value={n}>{n} steps</option>
          ))}
        </select>
      </div>

      {/* Dynamic Step Fields */}
      {numSteps > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {usageSteps.map((step, index) => (
            <div key={index} style={S.card}>
              <label style={{ ...S.label, marginBottom: 8 }}>
                Step {index + 1}
              </label>
              <textarea
                style={{ ...S.input, resize: 'vertical', minHeight: 70 }}
                value={step.description || ''}
                onChange={e => updateStep(index, e.target.value)}
                placeholder={`Describe step ${index + 1}...`}
                maxLength={500}
              />
              <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4, textAlign: 'right' }}>
                {step.description?.length || 0}/500 characters
              </div>
            </div>
          ))}
        </div>
      )}

      {numSteps === 0 && (
        <div style={{ padding: 32, textAlign: 'center', background: '#F9FAFB', borderRadius: 10, border: '1px dashed #E5E7EB' }}>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', fontFamily: "'Inter', sans-serif" }}>
            Select the number of steps above to add usage instructions
          </p>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// PRODUCT FORM MODAL
// ─────────────────────────────────────────────
function ProductFormModal({ initialData, categories, onClose, onSaved }) {
  const [form, setForm] = useState(initialData || emptyProduct())
  const [saving, setSaving] = useState(false)
  const [uploadingIdx, setUploadingIdx] = useState(null)
  const [activeTab, setActiveTab] = useState('basic') // basic | technical
  const [bundles, setBundles] = useState([])
  const [selectedBundles, setSelectedBundles] = useState([])
  const [loadingBundles, setLoadingBundles] = useState(true)
  const [gstin, setGstin] = useState('')
  // Subcategory support
  const [allSubcategories, setAllSubcategories] = useState([])
  const [subcategoriesForCategory, setSubcategoriesForCategory] = useState([])
  const [dbCategories, setDbCategories] = useState([])

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // Fetch GSTIN from settings
  useEffect(() => {
    const loadGstin = async () => {
      const gstinValue = await getSetting('gstin')
      setGstin(gstinValue || '27BZAPK4893D1ZZT')
    }
    loadGstin()
  }, [])

  // Fetch subcategories + categories from DB
  useEffect(() => {
    Promise.all([
      subcategoriesAPI.getAll({ active_only: 'false' }),
      categoriesAPI.getAll({ active_only: 'false' }),
    ]).then(([subRes, catRes]) => {
      setAllSubcategories(subRes.data || [])
      setDbCategories(catRes.data || [])
    }).catch(() => {})
  }, [])

  // Filter subcategories when category changes
  useEffect(() => {
    if (!form.category) { setSubcategoriesForCategory([]); return }
    const matchCat = dbCategories.find(c =>
      c.name.toLowerCase() === form.category.toLowerCase() ||
      c.slug === form.category.toLowerCase().replace(/\s+/g, '-')
    )
    if (matchCat) {
      setSubcategoriesForCategory(allSubcategories.filter(s => (s.category?.id || s.category_id) === matchCat.id))
    } else {
      setSubcategoriesForCategory(allSubcategories)
    }
  }, [form.category, dbCategories, allSubcategories])

  // Fetch bundles and currently tagged bundles when form opens
  useEffect(() => {
    const fetchBundlesAndTags = async () => {
      setLoadingBundles(true)
      try {
        // Fetch all active bundles
        const { data: bundlesData, error: bundlesError } = await supabase
          .from('bundles')
          .select('*')
          .eq('is_active', true)
          .order('name')
        
        if (bundlesError) throw bundlesError
        setBundles(bundlesData || [])

        // If editing, fetch currently tagged bundles via API
        if (form.id) {
          const { data: tagsData } = await productsAPI.getBundles(form.id)
          setSelectedBundles((tagsData || []).map(t => t.bundle_id))
        }
      } catch (err) {
        console.error('Error fetching bundles:', err)
        toast.error('Failed to load bundles')
      } finally {
        setLoadingBundles(false)
      }
    }

    fetchBundlesAndTags()
  }, [form.id])


  const handleImageUpload = async (e, idx) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      return toast.error('Only image/video files allowed')
    }
    if (file.size > 20 * 1024 * 1024) return toast.error('File must be < 20MB')
    
    // No dimension validation - removed to allow flexible image sizes
    
    // If this is a new product (no ID yet), save it first to get a real product ID
    if (!form.id) {
      toast.error('Please save the product first before uploading images')
      return
    }
    
    // Check if SKU exists - required for hierarchical FTP folder structure
    if (!form.sku && !form.custom_id) {
      toast.error('Please add a SKU or Custom ID and save the product before uploading images')
      return
    }
    
    setUploadingIdx(idx)
    try {
      // Find category and subcategory UUIDs from their names
      const categoryObj = dbCategories.find(c => 
        c.name.toLowerCase() === (form.category || '').toLowerCase() ||
        c.slug === (form.category || '').toLowerCase().replace(/\s+/g, '-')
      )
      const subcategoryObj = allSubcategories.find(s => 
        s.id === form.subcategory_id || 
        s.name.toLowerCase() === (form.subcategory || '').toLowerCase()
      )
      
      // Upload to Hostinger with UUID-based hierarchical structure
      // Path: /products/{categoryUUID}/{subcategoryUUID}/{SKU}/{productUUID}/image.webp
      // UUIDs never change even if category/subcategory names are updated
      const publicUrl = await uploadToHostinger(file, 'products', {
        categoryId: categoryObj?.id || 'uncategorized',
        subcategoryId: subcategoryObj?.id || 'general',
        sku: form.sku || form.custom_id || 'No-SKU',
        productId: form.id // Now guaranteed to be a real product ID
      })
      const imgs = [...form.images]
      if (idx < imgs.length) imgs[idx] = publicUrl
      else imgs.push(publicUrl)
      setField('images', imgs)
      toast.success('Uploaded!')
    } catch (err) {
      toast.error(err.message || 'Upload failed')
    } finally {
      setUploadingIdx(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Product name is required')
    if (!form.price) return toast.error('Price is required')
    setSaving(true)

    try {
      // Build product data — try with optional columns first, fall back without them
      const buildData = (includeOptional = true) => ({
        name: form.name.trim(),
        description: form.description || null,
        price: parseFloat(form.price),
        category: form.category,
        stock: parseInt(form.stock) || 0,
        images: form.images.filter(Boolean),
        tags: form.tags || [],
        size: form.size || null,
        hsn_code: form.hsn_code || '32089090',
        usage_steps: form.usageSteps && form.usageSteps.length > 0 ? form.usageSteps : [],
        sku: form.sku || null, // Always include SKU - required for image uploads
        ...(includeOptional && {
          original_price:  form.original_price  ? parseFloat(form.original_price)  : null,
          wholesale_price: form.wholesale_price ? parseFloat(form.wholesale_price) : null,
          dealer_price:    form.dealer_price    ? parseFloat(form.dealer_price)    : null,
          custom_id: form.custom_id || null,
          display_product_id: form.display_product_id || null,
          brand: form.brand || null,
          colour: form.colour || null,
          finish: form.finish || null,
          gtin_ean: form.gtin_ean || null,
          internal_barcode: form.internal_barcode || null,
          barcode_type: form.barcode_type || 'Code 128',
          mrp: form.mrp ? parseFloat(form.mrp) : null,
          status: form.status || 'Active',
          tech_details_title: form.techDetailsTitle || null,
          tech_details_description: form.techDetailsDescription || null,
          subcategory_id: form.subcategory_id || null,
          subcategory: form.subcategory || null,
        }),
      })

      let productId = form.id

      const tryUpsert = async (data) => {
        if (productId) {
          const { error } = await supabase.from('products').update(data).eq('id', productId)
          if (error) throw error
          toast.success('Product updated!')
        } else {
          const { data: row, error } = await supabase.from('products').insert(data).select().single()
          if (error) throw error
          productId = row.id
          // Update form state with the new product ID so images can be uploaded
          setField('id', row.id)
          toast.success('Product created! You can now upload images.')
        }
      }

      try {
        await tryUpsert(buildData(true))
      } catch (err) {
        // If optional columns don't exist yet, retry without them
        if (err.message?.includes('custom_id') || err.message?.includes('original_price') || err.message?.includes('wholesale_price') || err.message?.includes('dealer_price') || err.message?.includes('size')) {
          console.warn('Optional columns missing, retrying without them:', err.message)
          await tryUpsert(buildData(false))
        } else {
          throw err
        }
      }

      // Save technical bars
      await supabase.from('product_technical_bars').delete().eq('product_id', productId)
      if (form.techBars.length > 0) {
        const bars = form.techBars
          .filter(b => b.title.trim() && b.labels.some(l => l.trim()))
          .map((b, i) => ({
            product_id: productId,
            title: b.title.trim(),
            description: (b.description || '').trim(),
            labels: b.labels.filter(l => l.trim()),
            selected_value: b.selected_value || b.labels.find(l => l.trim()) || '',
            sort_order: i,
          }))
        if (bars.length > 0) {
          const { error: bErr } = await supabase.from('product_technical_bars').insert(bars)
          if (bErr) console.error('bars error:', bErr.message)
        }
      }

      // Save technical specs
      await supabase.from('product_specifications').delete().eq('product_id', productId)
      if (form.techSpecs.length > 0) {
        const specs = form.techSpecs
          .filter(s => s.spec_name.trim() && s.spec_value.trim())
          .map((s, i) => ({
            product_id: productId,
            spec_name: s.spec_name.trim(),
            spec_value: s.spec_value.trim(),
            sort_order: i,
          }))
        if (specs.length > 0) {
          const { error: sErr } = await supabase.from('product_specifications').insert(specs)
          if (sErr) console.error('specs error:', sErr.message)
        }
      }

      // Save bundle tags (product_bundles) via API
      if (selectedBundles.length > 0 || form.id) {
        try {
          await productsAPI.updateBundles(productId, selectedBundles)
        } catch (bundlesErr) {
          console.error('product_bundles error:', bundlesErr.message)
        }
      }

      onSaved()
    } catch (err) {
      toast.error(err.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const S = {
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px', overflowY: 'auto' },
    modal: { background: '#FFFFFF', borderRadius: 16, width: '100%', maxWidth: 860, boxShadow: '0 24px 64px rgba(0,0,0,0.2)', marginTop: 20, marginBottom: 20 },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #F0F0F0' },
    body: { padding: '24px' },
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000000', background: '#FFFFFF', outline: 'none', boxSizing: 'border-box' },
    tab: (active) => ({
      padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.8125rem',
      fontFamily: "'Inter', sans-serif", fontWeight: active ? 600 : 400,
      background: active ? '#CA2A31' : 'transparent',
      color: active ? '#FFFFFF' : '#666666', transition: 'all 0.15s',
    }),
  }

  return (
    <div style={S.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={S.modal}>
        {/* Header */}
        <div style={S.header}>
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.375rem', fontWeight: 700, color: '#000000', margin: 0 }}>
            {form.id ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999999', padding: 4, borderRadius: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ padding: '12px 24px 0', display: 'flex', gap: 8, borderBottom: '1px solid #F0F0F0' }}>
          <button style={S.tab(activeTab === 'basic')} onClick={() => setActiveTab('basic')}>Basic Info</button>
          <button style={S.tab(activeTab === 'images')} onClick={() => setActiveTab('images')}>Images</button>
          <button style={S.tab(activeTab === 'technical')} onClick={() => setActiveTab('technical')}>Technical Details</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={S.body}>
            {/* ── BASIC TAB ── */}
            {activeTab === 'basic' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {/* Product ID - Display for existing products, show "Auto-generated" for new */}
                  <div>
                    <label style={S.label}>Product ID {!form.id && <span style={{ color: '#888', fontWeight: 400 }}>(Auto-generated on save)</span>}</label>
                    <input 
                      style={{ ...S.input, background: '#F5F5F5', cursor: 'not-allowed' }} 
                      value={form.display_product_id || (form.id ? form.id : 'Will be auto-generated')} 
                      readOnly 
                      disabled 
                    />
                  </div>
                  <div>
                    <label style={S.label}>Product Name *</label>
                    <input style={S.input} value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Pearl Blue Metallic" required />
                  </div>
                  <div>
                    <label style={S.label}>Price (₹) * <span style={{ color: '#888', fontWeight: 400 }}>(normal user price)</span></label>
                    <input style={S.input} type="number" min="0" step="0.01" value={form.price} onChange={e => setField('price', e.target.value)} placeholder="999" required />
                  </div>
                  <div>
                    <label style={S.label}>Original Price (₹) <span style={{ color: '#888', fontWeight: 400 }}>(crossed out for discount)</span></label>
                    <input style={S.input} type="number" min="0" step="0.01" value={form.original_price} onChange={e => setField('original_price', e.target.value)} placeholder="1299 (optional)" />
                  </div>
                  <div>
                    <label style={S.label}>Wholesale Price (₹) <span style={{ color: '#888', fontWeight: 400 }}>(for wholesalers)</span></label>
                    <input style={S.input} type="number" min="0" step="0.01" value={form.wholesale_price} onChange={e => setField('wholesale_price', e.target.value)} placeholder="e.g. 750" />
                  </div>
                  <div>
                    <label style={S.label}>Dealer Price (₹) <span style={{ color: '#888', fontWeight: 400 }}>(for dealers)</span></label>
                    <input style={S.input} type="number" min="0" step="0.01" value={form.dealer_price} onChange={e => setField('dealer_price', e.target.value)} placeholder="e.g. 650" />
                  </div>
                  <div>
                    <label style={S.label}>Category *</label>
                    <select style={S.input} value={form.category} onChange={e => { setField('category', e.target.value); setField('subcategory_id', '') }}>
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>Subcategory</label>
                    <select style={S.input} value={form.subcategory_id || ''} onChange={e => {
                      const sub = subcategoriesForCategory.find(s => s.id === e.target.value)
                      setField('subcategory_id', e.target.value)
                      setField('subcategory', sub?.name || '')
                    }}>
                      <option value="">— No Subcategory —</option>
                      {subcategoriesForCategory.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    {subcategoriesForCategory.length === 0 && form.category && (
                      <p style={{ fontSize: '0.6875rem', color: '#AAA', fontFamily: "'Inter', sans-serif", margin: '4px 0 0' }}>
                        No subcategories for this category yet. Add them in Admin → Subcategories.
                      </p>
                    )}
                  </div>
                  <div>
                    <label style={S.label}>Stock Quantity</label>
                    <input style={S.input} type="number" min="0" value={form.stock} onChange={e => setField('stock', e.target.value)} placeholder="10" />
                  </div>
                  <div>
                    <label style={S.label}>SKU / Custom ID</label>
                    <input style={S.input} value={form.custom_id} onChange={e => setField('custom_id', e.target.value)} placeholder="KK-001" />
                  </div>
                  <div>
                    <label style={S.label}>Size/Variants (comma-separated)</label>
                    <input style={S.input} value={form.size} onChange={e => setField('size', e.target.value)} placeholder="50ml, 100ml, 250ml" />
                  </div>
                  
                  {/* NEW INVENTORY FIELDS */}
                  <div style={{ gridColumn: '1 / -1', marginTop: 8, padding: '12px 16px', background: '#F8F8F8', borderRadius: 8 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#333', fontFamily: "'Inter', sans-serif", marginTop: 0, marginBottom: 12 }}>
                      Inventory & Barcode Details
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div>
                        <label style={S.label}>SKU</label>
                        <input style={S.input} value={form.sku || ''} onChange={e => setField('sku', e.target.value)} placeholder="XK-CR-100" />
                      </div>
                      <div>
                        <label style={S.label}>HSN/SAC Code <span style={{ color: '#888', fontWeight: 400 }}>(for tax)</span></label>
                        <input style={S.input} value={form.hsn_code || '32089090'} onChange={e => setField('hsn_code', e.target.value)} placeholder="32089090" />
                      </div>
                      <div>
                        <label style={S.label}>Brand</label>
                        <input style={S.input} value={form.brand || ''} onChange={e => setField('brand', e.target.value)} placeholder="Xtreme Kolorz" />
                      </div>
                      <div>
                        <label style={S.label}>Colour</label>
                        <input style={S.input} value={form.colour || ''} onChange={e => setField('colour', e.target.value)} placeholder="Candy Red" />
                      </div>
                      <div>
                        <label style={S.label}>Finish</label>
                        <input style={S.input} value={form.finish || ''} onChange={e => setField('finish', e.target.value)} placeholder="Candy, Metallic, Matte" />
                      </div>
                      <div>
                        <label style={S.label}>GTIN/EAN</label>
                        <input style={S.input} value={form.gtin_ean || ''} onChange={e => setField('gtin_ean', e.target.value)} placeholder="Blank initially" />
                      </div>
                      <div>
                        <label style={S.label}>Internal Barcode</label>
                        <input style={S.input} value={form.internal_barcode || ''} onChange={e => setField('internal_barcode', e.target.value)} placeholder="100001" />
                      </div>
                      <div>
                        <label style={S.label}>Barcode Type</label>
                        <select style={S.input} value={form.barcode_type || 'Code 128'} onChange={e => setField('barcode_type', e.target.value)}>
                          <option value="Code 128">Code 128</option>
                          <option value="Code 39">Code 39</option>
                          <option value="EAN-13">EAN-13</option>
                          <option value="UPC-A">UPC-A</option>
                          <option value="QR Code">QR Code</option>
                        </select>
                      </div>
                      <div>
                        <label style={S.label}>MRP (₹)</label>
                        <input style={S.input} type="number" min="0" step="0.01" value={form.mrp || ''} onChange={e => setField('mrp', e.target.value)} placeholder="Maximum Retail Price" />
                      </div>
                      <div>
                        <label style={S.label}>Status</label>
                        <select style={S.input} value={form.status || 'Active'} onChange={e => setField('status', e.target.value)}>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Discontinued">Discontinued</option>
                        </select>
                      </div>
                      <div style={{ gridColumn: '1 / -1', padding: '10px 12px', background: '#E8F5E9', borderRadius: 6, border: '1px solid #A5D6A7' }}>
                        <label style={{ ...S.label, marginBottom: 2 }}>Company GSTIN <span style={{ color: '#888', fontWeight: 400 }}>(from global settings)</span></label>
                        <input 
                          style={{ ...S.input, background: '#F5F5F5', cursor: 'not-allowed', fontSize: '0.8125rem' }} 
                          value={gstin} 
                          readOnly 
                          disabled 
                        />
                        <p style={{ fontSize: '0.6875rem', color: '#558B2F', margin: '4px 0 0 0', fontFamily: "'Inter', sans-serif" }}>
                          ℹ️ This GSTIN is used on invoices. Change it in Global Settings if needed.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* RELATED BUNDLES SECTION */}
                  <div style={{ gridColumn: '1 / -1', marginTop: 8, padding: '12px 16px', background: '#F8F8F8', borderRadius: 8 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#333', fontFamily: "'Inter', sans-serif", marginTop: 0, marginBottom: 12 }}>
                      Related Bundles
                    </h4>
                    {loadingBundles ? (
                      <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                        <div style={{ width: 24, height: 24, border: '2px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 8px' }} />
                        <span style={{ fontSize: '0.75rem', fontFamily: "'Inter', sans-serif" }}>Loading bundles...</span>
                      </div>
                    ) : bundles.length === 0 ? (
                      <p style={{ fontSize: '0.8125rem', color: '#999', fontFamily: "'Inter', sans-serif", margin: 0 }}>
                        No active bundles available. Create bundles first to tag products.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                        {bundles.map(bundle => {
                          const isSelected = selectedBundles.includes(bundle.id)
                          const totalPrice = bundle.bundle_price || 0
                          const savings = bundle.description && bundle.description.includes('Save') 
                            ? bundle.description 
                            : null

                          return (
                            <label
                              key={bundle.id}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 10,
                                padding: '10px 12px',
                                background: isSelected ? '#FFF0F0' : '#FFFFFF',
                                border: isSelected ? '2px solid #CA2A31' : '1px solid #E0E0E0',
                                borderRadius: 8,
                                cursor: 'pointer',
                                transition: 'all 0.15s',
                              }}
                              onMouseEnter={e => !isSelected && (e.currentTarget.style.borderColor = '#CA2A31')}
                              onMouseLeave={e => !isSelected && (e.currentTarget.style.borderColor = '#E0E0E0')}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={e => {
                                  if (e.target.checked) {
                                    setSelectedBundles([...selectedBundles, bundle.id])
                                  } else {
                                    setSelectedBundles(selectedBundles.filter(id => id !== bundle.id))
                                  }
                                }}
                                style={{
                                  width: 16,
                                  height: 16,
                                  marginTop: 2,
                                  cursor: 'pointer',
                                  accentColor: '#CA2A31',
                                  flexShrink: 0
                                }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif", margin: 0, marginBottom: 4 }}>
                                  {bundle.name}
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#CA2A31', fontFamily: "'Inter', sans-serif" }}>
                                    ₹{Number(totalPrice).toLocaleString('en-IN')}
                                  </span>
                                  {savings && (
                                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#16A34A', background: '#F0FDF4', padding: '2px 8px', borderRadius: 999, fontFamily: "'Inter', sans-serif" }}>
                                      {savings}
                                    </span>
                                  )}
                                </div>
                                {bundle.description && !bundle.description.includes('Save') && (
                                  <p style={{ fontSize: '0.6875rem', color: '#666', fontFamily: "'Inter', sans-serif", margin: '4px 0 0', lineHeight: 1.4 }}>
                                    {bundle.description}
                                  </p>
                                )}
                              </div>
                            </label>
                          )
                        })}
                      </div>
                    )}
                    <p style={{ fontSize: '0.6875rem', color: '#888', fontFamily: "'Inter', sans-serif", marginTop: 12, marginBottom: 0 }}>
                      Selected bundles will be shown as recommendations on this product's page.
                    </p>
                  </div>
                  
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={S.label}>Tags (comma-separated)</label>
                    <input
                      style={S.input}
                      value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags}
                      onChange={e => setField('tags', e.target.value.split(',').map(t => t.trim()).filter(Boolean))}
                      placeholder="metallic, pearl, automotive"
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={S.label}>Description</label>
                    <textarea
                      style={{ ...S.input, height: 100, resize: 'vertical' }}
                      value={form.description || ''}
                      onChange={e => setField('description', e.target.value)}
                      placeholder="Describe the product..."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── IMAGES TAB ── */}
            {activeTab === 'images' && (
              <div>
                {!form.id && (
                  <div style={{ padding: '12px 16px', background: '#FFF3CD', border: '1px solid #FFC107', borderRadius: 8, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <AlertCircle size={18} style={{ color: '#F59E0B', flexShrink: 0 }} />
                    <p style={{ fontSize: '0.8125rem', color: '#856404', fontFamily: "'Inter', sans-serif", margin: 0 }}>
                      <strong>Save the product first</strong> to enable image uploads. Fill in the basic details (including SKU) and click "Save Product" below.
                    </p>
                  </div>
                )}
                {form.id && !form.sku && !form.custom_id && (
                  <div style={{ padding: '12px 16px', background: '#FFF3CD', border: '1px solid #FFC107', borderRadius: 8, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <AlertCircle size={18} style={{ color: '#F59E0B', flexShrink: 0 }} />
                    <p style={{ fontSize: '0.8125rem', color: '#856404', fontFamily: "'Inter', sans-serif", margin: 0 }}>
                      <strong>SKU or Custom ID required</strong> for image uploads. Add a SKU in the Details tab and save the product.
                    </p>
                  </div>
                )}
                <p style={{ fontSize: '0.8125rem', color: '#666666', fontFamily: "'Inter', sans-serif", marginBottom: 16 }}>
                  Upload images or paste public URLs. First image is the main product image.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
                  {[...Array(Math.max(form.images.length + 1, 4))].map((_, idx) => {
                    const url = form.images[idx] || ''
                    return (
                      <div key={idx} style={{ position: 'relative' }}>
                        {/* Preview */}
                        <div style={{ aspectRatio: '1', border: '2px dashed #E0E0E0', borderRadius: 10, overflow: 'hidden', background: '#FAFAFA', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                          {url ? (
                            <>
                              <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { e.target.style.display = 'none' }} />
                              <button
                                type="button"
                                onClick={() => setField('images', form.images.filter((_, i) => i !== idx))}
                                style={{ position: 'absolute', top: 4, right: 4, background: '#EF4444', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}
                              ><X size={12} /></button>
                            </>
                          ) : uploadingIdx === idx ? (
                            <div style={{ textAlign: 'center', color: '#999999' }}>
                              <div style={{ width: 24, height: 24, border: '2px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 6px' }} />
                              <span style={{ fontSize: '0.6875rem' }}>Uploading...</span>
                            </div>
                          ) : (
                            <label style={{ cursor: form.id ? 'pointer' : 'not-allowed', textAlign: 'center', color: form.id ? '#CCCCCC' : '#E0E0E0', padding: 12, opacity: form.id ? 1 : 0.5 }}>
                              <Upload size={24} style={{ margin: '0 auto 4px', display: 'block' }} />
                              <span style={{ fontSize: '0.6875rem', fontFamily: "'Inter', sans-serif" }}>
                                {form.id ? 'Upload' : 'Save first'}
                              </span>
                              {form.id && <input type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={e => handleImageUpload(e, idx)} />}
                            </label>
                          )}
                        </div>
                        {/* URL input */}
                        <input
                          style={{ ...S.input, fontSize: '0.6875rem', padding: '5px 8px' }}
                          value={url}
                          onChange={e => {
                            const imgs = [...form.images]
                            if (idx < imgs.length) imgs[idx] = e.target.value
                            else imgs.push(e.target.value)
                            setField('images', imgs)
                          }}
                          placeholder="or paste URL"
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ── TECHNICAL TAB ── */}
            {activeTab === 'technical' && (
              <>
                <TechDetailsEditor
                  techBars={form.techBars}
                  techSpecs={form.techSpecs}
                  techDetailsTitle={form.techDetailsTitle}
                  techDetailsDescription={form.techDetailsDescription}
                  onChange={(key, val) => setField(key, val)}
                />
                <UsageStepsEditor
                  usageSteps={form.usageSteps}
                  numSteps={form.numSteps}
                  onChange={(key, val) => setField(key, val)}
                />
              </>
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: '16px 24px', borderTop: '1px solid #F0F0F0', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={onClose}
              style={{ padding: '9px 20px', border: '1px solid #E0E0E0', borderRadius: 8, background: '#FFFFFF', cursor: 'pointer', fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#666666' }}>
              Cancel
            </button>
            <button type="submit" disabled={saving}
              style={{ padding: '9px 24px', border: 'none', borderRadius: 8, background: saving ? '#FFAAAA' : '#CA2A31', cursor: saving ? 'not-allowed' : 'pointer', fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#FFFFFF', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              {saving ? <><div style={{ width: 14, height: 14, border: '2px solid #FFFFFF', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Saving...</> : <><Save size={14} /> {form.id ? 'Save Changes' : 'Create Product'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// PRODUCTS TAB
// ─────────────────────────────────────────────
function ProductsTab({ products, categories, onRefresh }) {
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const filtered = products.filter(p => {
    const q = search.toLowerCase()
    return (
      (!q || p.name?.toLowerCase().includes(q) || (p.custom_id || '').toLowerCase().includes(q)) &&
      (!catFilter || p.category === catFilter)
    )
  })

  const handleEdit = async (product) => {
    // Fetch tech bars + specs for this product
    const [barsRes, specsRes] = await Promise.all([
      supabase.from('product_technical_bars').select('*').eq('product_id', product.id).order('sort_order'),
      supabase.from('product_specifications').select('*').eq('product_id', product.id).order('sort_order'),
    ])
    
    // Parse usage_steps if it exists
    const usageSteps = Array.isArray(product.usage_steps) ? product.usage_steps : []
    const numSteps = usageSteps.length
    
    setEditData({
      ...product,
      // Ensure all pricing fields are present
      original_price:  product.original_price  || '',
      wholesale_price: product.wholesale_price || '',
      dealer_price:    product.dealer_price    || '',
      custom_id:       product.custom_id       || '',
      size:            product.size            || '',
      techBars: (barsRes.data || []).map(b => ({ ...b, labels: b.labels || [] })),
      techSpecs: specsRes.data || [],
      techDetailsTitle: product.tech_details_title || '',
      techDetailsDescription: product.tech_details_description || '',
      usageSteps: usageSteps,
      numSteps: numSteps,
    })
    setShowForm(true)
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    setDeleting(id)
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) toast.error(error.message)
    else { toast.success('Product deleted'); onRefresh() }
    setDeleting(null)
  }

  const filteredIds = filtered.map(p => p.id)
  const allSelected = filteredIds.length > 0 && filteredIds.every(id => selected.has(id))
  const someSelected = filteredIds.some(id => selected.has(id))

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(prev => { const next = new Set(prev); filteredIds.forEach(id => next.delete(id)); return next })
    } else {
      setSelected(prev => new Set([...prev, ...filteredIds]))
    }
  }

  const toggleOne = (id) => {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  const handleBulkDelete = async () => {
    const count = selected.size
    if (!window.confirm(`Delete ${count} selected product${count > 1 ? 's' : ''}? This cannot be undone.`)) return
    setBulkDeleting(true)
    const ids = [...selected]
    const { error } = await supabase.from('products').delete().in('id', ids)
    if (error) toast.error(error.message)
    else { toast.success(`${count} product${count > 1 ? 's' : ''} deleted`); setSelected(new Set()); onRefresh() }
    setBulkDeleting(false)
  }

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#AAAAAA' }} />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search products..."
            style={{ width: '100%', padding: '8px 12px 8px 32px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", color: '#000000', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <select
          value={catFilter} onChange={e => setCatFilter(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", color: '#000000', background: '#FFFFFF', cursor: 'pointer', outline: 'none' }}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {selected.size > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            style={{ padding: '8px 18px', background: '#EF4444', border: 'none', borderRadius: 7, color: '#FFFFFF', fontSize: '0.8125rem', fontWeight: 600, cursor: bulkDeleting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif", flexShrink: 0, opacity: bulkDeleting ? 0.7 : 1 }}
          >
            <Trash2 size={14} /> {bulkDeleting ? 'Deleting…' : `Delete ${selected.size} selected`}
          </button>
        )}
        <button
          onClick={() => { setEditData(null); setShowForm(true) }}
          style={{ padding: '8px 18px', background: '#CA2A31', border: 'none', borderRadius: 7, color: '#FFFFFF', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif", flexShrink: 0 }}
        >
          <Plus size={14} /> Add Product
        </button>
      </div>

      {/* Table */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
            <thead>
              <tr style={{ background: '#FAFAFA' }}>
                <th style={{ padding: '10px 16px', width: 40, borderBottom: '1px solid #F0F0F0' }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={el => { if (el) el.indeterminate = someSelected && !allSelected }}
                    onChange={toggleSelectAll}
                    style={{ cursor: 'pointer', width: 15, height: 15, accentColor: '#CA2A31' }}
                  />
                </th>
                {['Product', 'Category', 'Price', 'Stock', ''].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase', borderBottom: '1px solid #F0F0F0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: '#AAAAAA', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>
                  {search || catFilter ? 'No products match your search.' : 'No products yet. Add your first product.'}
                </td></tr>
              ) : filtered.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #F8F8F8', transition: 'background 0.1s', background: selected.has(p.id) ? '#FFF5F5' : 'transparent' }}
                  onMouseEnter={e => { if (!selected.has(p.id)) e.currentTarget.style.background = '#FAFAFA' }}
                  onMouseLeave={e => { e.currentTarget.style.background = selected.has(p.id) ? '#FFF5F5' : 'transparent' }}>
                  <td style={{ padding: '12px 16px', width: 40 }}>
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      onChange={() => toggleOne(p.id)}
                      style={{ cursor: 'pointer', width: 15, height: 15, accentColor: '#CA2A31' }}
                    />
                  </td><td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt="" style={{ width: 40, height: 40, borderRadius: 7, objectFit: 'cover', flexShrink: 0, border: '1px solid #E5E5E5' }} onError={e => e.target.style.display = 'none'} />
                      ) : (
                        <div style={{ width: 40, height: 40, borderRadius: 7, background: '#F0F0F0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Package size={16} style={{ color: '#CCCCCC' }} />
                        </div>
                      )}
                      <div>
                        <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#000000', fontFamily: "'Inter', sans-serif", margin: 0 }}>{p.name}</p>
                        {p.custom_id && <p style={{ fontSize: '0.6875rem', color: '#AAAAAA', fontFamily: "'Inter', sans-serif", margin: 0 }}>SKU: {p.custom_id}</p>}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555555', fontFamily: "'Inter', sans-serif" }}>{p.category}</td>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', fontWeight: 700, color: '#000000', fontFamily: "'Inter', sans-serif" }}>
                    ₹{Number(p.price).toLocaleString('en-IN')}
                    {p.original_price && p.original_price > p.price && (
                      <span style={{ marginLeft: 6, fontSize: '0.6875rem', color: '#16A34A', fontWeight: 600, background: '#F0FDF4', padding: '1px 6px', borderRadius: 999 }}>
                        -{Math.round(((p.original_price - p.price) / p.original_price) * 100)}%
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '3px 10px', borderRadius: 999, fontFamily: "'Inter', sans-serif",
                      background: p.stock === 0 ? '#FEF2F2' : p.stock < 10 ? '#FFFBEB' : '#F0FDF4',
                      color: p.stock === 0 ? '#DC2626' : p.stock < 10 ? '#D97706' : '#16A34A',
                    }}>
                      {p.stock === 0 ? 'Out of stock' : `${p.stock}`}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <button onClick={() => handleEdit(p)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888888', padding: '6px', borderRadius: 6, marginRight: 4, transition: 'all 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#CA2A31'; e.currentTarget.style.background = '#FFF0F0' }}
                      onMouseLeave={e => { e.currentTarget.style.color = '#888888'; e.currentTarget.style.background = 'transparent' }}>
                      <Edit2 size={15} />
                    </button>
                    <button onClick={() => handleDelete(p.id, p.name)} disabled={deleting === p.id}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888888', padding: '6px', borderRadius: 6, transition: 'all 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#EF4444'; e.currentTarget.style.background = '#FEF2F2' }}
                      onMouseLeave={e => { e.currentTarget.style.color = '#888888'; e.currentTarget.style.background = 'transparent' }}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product form modal */}
      {showForm && (
        <ProductFormModal
          initialData={editData}
          categories={categories}
          onClose={() => { setShowForm(false); setEditData(null) }}
          onSaved={() => { setShowForm(false); setEditData(null); onRefresh() }}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function AdminProductsPage() {
  const [tab, setTab] = useState('dashboard')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [categories, setCategories] = useState([...CATEGORIES_DEFAULT])
  const [loading, setLoading] = useState(true)

  const loadAll = async () => {
    setLoading(true)
    const [prodsRes, ordersRes, catsRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*, order_items(*, products(name, images, price))').order('created_at', { ascending: false }),
      supabase.from('categories').select('name').eq('is_active', true).order('sort_order'),
    ])
    if (prodsRes.data) setProducts(prodsRes.data)
    if (ordersRes.data) setOrders(ordersRes.data)
    if (catsRes.data?.length) setCategories(catsRes.data.map(c => c.name))
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [])

  const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { id: 'products',  label: 'Products',  icon: Package },
  ]

  return (
    <>
      <Helmet><title>Admin | Kustom Koats</title></Helmet>
      <KKAdminLayout>
        {/* Page tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: tab === t.id ? 600 : 400,
                background: tab === t.id ? '#CA2A31' : '#FFFFFF',
                color: tab === t.id ? '#FFFFFF' : '#444444',
                boxShadow: tab === t.id ? '0 2px 8px rgba(255,0,0,0.2)' : 'none',
                border: tab === t.id ? 'none' : '1px solid #E5E5E5',
                transition: 'all 0.15s',
              }}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
            <div style={{ width: 32, height: 32, border: '3px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : (
          <>
            {tab === 'dashboard' && <DashboardTab products={products} orders={orders} />}
            {tab === 'products'  && <ProductsTab products={products} categories={categories} onRefresh={loadAll} />}
          </>
        )}
      </KKAdminLayout>
    </>
  )
}
