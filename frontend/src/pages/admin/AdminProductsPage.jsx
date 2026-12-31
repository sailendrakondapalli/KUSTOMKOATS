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

const SUBCATEGORY_CODE_BY_NAME = {
  KUSTOMSIGNATURE: 'KS',
  KUSTOMSIGNATURES: 'KS',
  REALCANDY: 'RC',
  PRISMX: 'PX',
  MONOX: 'MX',
  METALX: 'ML',
  SHIFTX: 'SX',
  OEMX: 'OX',
  CARBONX: 'CX',
  HYPERX: 'HX',
}

const getCanonicalSubcategoryCode = (name) => {
  const key = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return SUBCATEGORY_CODE_BY_NAME[key] || ''
}

const emptyProduct = () => ({
  name: '', description: '',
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
  social_media_links: { instagram: '', facebook: '', youtube: '' },
  
  // New Base Pricing Structure
  base_price: {
    base_quantity_ml: '', // Reference size (e.g., 100, 250, 500, 1000)
    original_price: '',
    wholesale_price: '',
    dealer_price: '',
    sale_price: '' // This is the main price for the base quantity
  },
  
  // Discount Rule (single quantity-based rule)
  discount_rules: [
    { quantity_ml: '', discount_percent: '' }
  ],
  
  // Variant sizes (comma-separated input, then calculated)
  variant_input: '', // User input field
  variants: [], // Calculated variants with prices
  show_variants: false // Toggle to show variant input
})

const emptyBar  = () => ({ title: '', labels: ['', '', ''], selected_value: '' })
const emptySpec = () => ({ spec_name: '', spec_value: '' })

const parseVariantQuantityMl = (value) => {
  const text = String(value ?? '').trim().toLowerCase()
  const quantity = parseFloat(text.replace(/[^0-9.]/g, ''))
  if (!Number.isFinite(quantity) || quantity <= 0) return null
  return text.includes('l') && !text.includes('ml') ? quantity * 1000 : quantity
}

const calculateVariantPriceFromBase = (variantName, basePrice, discountRules, priceType) => {
  const baseAmount = Number(basePrice?.[priceType])
  const baseQuantity = Number(basePrice?.base_quantity_ml)
  const quantity = parseVariantQuantityMl(variantName)
  if (!Number.isFinite(baseAmount) || baseAmount < 0 || !Number.isFinite(baseQuantity) || baseQuantity <= 0 || !quantity) {
    return null
  }

  let calculated = (quantity / baseQuantity) * baseAmount
  const rule = (discountRules || []).slice(0, 1).find((item) => {
    const threshold = Number(item?.quantity_ml)
    const percent = Number(item?.discount_percent)
    return Number.isFinite(threshold) && threshold > 0 && Number.isFinite(percent) && percent > 0
  })

  if (rule) {
    const units = Math.floor(quantity / Number(rule.quantity_ml))
    const discountPercent = Math.min(units * Number(rule.discount_percent), 50)
    calculated -= (calculated * discountPercent) / 100
  }

  return Math.round(calculated * 100) / 100
}

const recalculateExistingVariants = (variants, basePrice, discountRules) =>
  (variants || []).map((variant) => {
    const updated = { ...variant }
    const priceFields = [
      ['original_price', 'original_price'],
      ['wholesale_price', 'wholesale_price'],
      ['dealer_price', 'dealer_price'],
      ['price', 'sale_price'],
    ]

    priceFields.forEach(([variantField, baseField]) => {
      const calculated = calculateVariantPriceFromBase(variant.name, basePrice, discountRules, baseField)
      if (calculated !== null) updated[variantField] = calculated
    })

    return updated
  })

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
// SOCIAL MEDIA LINKS EDITOR (inside product form)
// ─────────────────────────────────────────────
function SocialMediaLinksEditor({ socialMediaLinks, onChange }) {
  const S = {
    secHead: { fontSize: '0.9375rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 },
    hint: { fontSize: '0.75rem', fontWeight: 400, color: '#999' },
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
    card: { background: '#FAFAFA', border: '1px solid #F0F0F0', borderRadius: 10, padding: '14px 16px', marginBottom: 10 },
  }

  const links = socialMediaLinks || { instagram: '', facebook: '', youtube: '' }

  const updateLink = (platform, value) => {
    onChange('social_media_links', {
      ...links,
      [platform]: value
    })
  }

  return (
    <div style={{ marginTop: 24 }}>
      <div style={S.secHead}>
        🎥 Social Media Demo Links
        <span style={S.hint}>(Optional - Product demo videos/reels)</span>
      </div>
      <p style={{ fontSize: '0.8125rem', color: '#666', marginBottom: 16, fontFamily: "'Inter', sans-serif" }}>
        Add links to Instagram reels, Facebook videos, or YouTube videos showing how to use this product. 
        Icons will only appear on the product page if links are provided.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Instagram */}
        <div style={S.card}>
          <label style={S.label}>
            📷 Instagram Reel URL
          </label>
          <input
            type="url"
            style={S.input}
            value={links.instagram || ''}
            onChange={e => updateLink('instagram', e.target.value)}
            placeholder="https://www.instagram.com/reel/abc123..."
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            Paste the full Instagram reel link
          </div>
        </div>

        {/* Facebook */}
        <div style={S.card}>
          <label style={S.label}>
            📘 Facebook Video URL
          </label>
          <input
            type="url"
            style={S.input}
            value={links.facebook || ''}
            onChange={e => updateLink('facebook', e.target.value)}
            placeholder="https://www.facebook.com/watch?v=123456..."
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            Paste the full Facebook video link
          </div>
        </div>

        {/* YouTube */}
        <div style={S.card}>
          <label style={S.label}>
            🎬 YouTube Video URL
          </label>
          <input
            type="url"
            style={S.input}
            value={links.youtube || ''}
            onChange={e => updateLink('youtube', e.target.value)}
            placeholder="https://www.youtube.com/watch?v=abc123xyz..."
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            Paste the full YouTube video link
          </div>
        </div>
      </div>

      {/* Preview of which icons will show */}
      {(links.instagram || links.facebook || links.youtube) && (
        <div style={{ marginTop: 16, padding: 12, background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369A1', marginBottom: 6 }}>
            ✓ Icons that will appear on product page:
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {links.instagram && (
              <span style={{ fontSize: '0.75rem', background: '#FFF', padding: '4px 8px', borderRadius: 6, border: '1px solid #E0E0E0' }}>
                📷 Instagram
              </span>
            )}
            {links.facebook && (
              <span style={{ fontSize: '0.75rem', background: '#FFF', padding: '4px 8px', borderRadius: 6, border: '1px solid #E0E0E0' }}>
                📘 Facebook
              </span>
            )}
            {links.youtube && (
              <span style={{ fontSize: '0.75rem', background: '#FFF', padding: '4px 8px', borderRadius: 6, border: '1px solid #E0E0E0' }}>
                🎬 YouTube
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// NEW PRICING & VARIANTS SYSTEM (v2.0)
// ─────────────────────────────────────────────

// Base Pricing Section
function BasePricingSection({ basePrice, onChange }) {
  const S = {
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
  }

  const updateBasePrice = (field, value) => {
    onChange('base_price', { ...basePrice, [field]: value })
  }

  return (
    <div style={{ marginTop: 24, padding: '20px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12 }}>
      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 4 }}>
        📊 Initial Variant / Base Pricing
      </div>
      <p style={{ fontSize: '0.8125rem', color: '#64748B', marginBottom: 16, fontFamily: "'Inter', sans-serif" }}>
        Set the base size and pricing that will be used to calculate other variant prices proportionally
      </p>

      {/* Reference Size/Quantity - MOST IMPORTANT */}
      <div style={{ marginBottom: 20, padding: '16px', background: '#FFF', borderRadius: 8, border: '2px solid #CA2A31' }}>
        <label style={{ ...S.label, color: '#CA2A31', fontSize: '0.875rem', marginBottom: 8 }}>
          Base Size / Quantity (ML) * <span style={{ color: '#666', fontWeight: 400 }}>(Reference for price calculation)</span>
        </label>
        <input
          type="number"
          style={{ ...S.input, borderColor: '#CA2A31', borderWidth: '2px', fontSize: '1rem', fontWeight: 600 }}
          value={basePrice.base_quantity_ml || ''}
          onChange={e => updateBasePrice('base_quantity_ml', e.target.value)}
          placeholder="e.g., 100, 250, 500, 1000"
          min="1"
          required
        />
        <div style={{ fontSize: '0.75rem', color: '#CA2A31', marginTop: 6, fontWeight: 600 }}>
          💡 This is the reference size for all prices below (e.g., if prices are for 250ml, enter 250)
        </div>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', 
        gap: 12,
      }}>
        <div>
          <label style={S.label}>Original Price (₹)</label>
          <input
            type="number"
            style={S.input}
            value={basePrice.original_price || ''}
            onChange={e => updateBasePrice('original_price', e.target.value)}
            placeholder="e.g., 1500"
            min="0"
            step="0.01"
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            Crossed-out/MRP
          </div>
        </div>

        <div>
          <label style={S.label}>Wholesale Price (₹)</label>
          <input
            type="number"
            style={S.input}
            value={basePrice.wholesale_price || ''}
            onChange={e => updateBasePrice('wholesale_price', e.target.value)}
            placeholder="e.g., 1200"
            min="0"
            step="0.01"
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            For wholesalers
          </div>
        </div>

        <div>
          <label style={S.label}>Workshop Price (₹)</label>
          <input
            type="number"
            style={S.input}
            value={basePrice.dealer_price || ''}
            onChange={e => updateBasePrice('dealer_price', e.target.value)}
            placeholder="e.g., 1100"
            min="0"
            step="0.01"
          />
          <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
            For workshops
          </div>
        </div>

        <div>
          <label style={{ ...S.label, color: '#CA2A31' }}>Sale Price (₹) *</label>
          <input
            type="number"
            style={{ ...S.input, borderColor: '#CA2A31', borderWidth: '1.5px' }}
            value={basePrice.sale_price || ''}
            onChange={e => updateBasePrice('sale_price', e.target.value)}
            placeholder="e.g., 1000"
            min="0"
            step="0.01"
            required
          />
          <div style={{ fontSize: '0.6875rem', color: '#CA2A31', marginTop: 4, fontWeight: 600 }}>
            Base price for users
          </div>
        </div>
      </div>

      {basePrice.base_quantity_ml && basePrice.sale_price && (
        <div style={{ marginTop: 16, padding: 12, background: '#E0F2FE', border: '1px solid #BAE6FD', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369A1', marginBottom: 4 }}>
            ✓ Base Reference Set:
          </div>
          <div style={{ fontSize: '0.875rem', color: '#0369A1', fontWeight: 700 }}>
            {basePrice.base_quantity_ml}ml = ₹{parseFloat(basePrice.sale_price).toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.6875rem', color: '#0369A1', marginTop: 4 }}>
            Other variant prices will be calculated proportionally from this base
          </div>
        </div>
      )}
    </div>
  )
}

// Discount Rules Section
function DiscountRulesSection({ discountRules, onChange }) {
  const S = {
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
  }

  const updateRule = (index, field, value) => {
    const updated = [...discountRules]
    updated[index] = { ...updated[index], [field]: value }
    onChange('discount_rules', updated)
  }

  return (
    <div style={{ marginTop: 20, padding: '20px', background: '#FFF9E6', border: '1px solid #FDE68A', borderRadius: 12 }}>
      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 4 }}>
        💰 Discount Rule (Optional)
      </div>
      <p style={{ fontSize: '0.8125rem', color: '#92400E', marginBottom: 8, fontFamily: "'Inter', sans-serif" }}>
        Set one quantity-based discount that multiplies for larger variants.
      </p>
      <div style={{ padding: '10px 12px', background: '#FEF3C7', borderRadius: 6, marginBottom: 16 }}>
        <p style={{ fontSize: '0.75rem', color: '#92400E', fontFamily: "'Inter', sans-serif", margin: 0, lineHeight: 1.5 }}>
          <strong>💡 How it works:</strong> Discount multiplies based on quantity units.<br/>
          Example: "Up to 500ml = 2%" means:<br/>
          • 500ml → 2% off (1 unit)<br/>
          • 1000ml → 4% off (2 units × 2%)<br/>
          • 2000ml → 8% off (4 units × 2%)
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {discountRules.slice(0, 1).map((rule) => (
          <div key="primary-discount-rule" style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: 12,
            padding: '16px',
            background: '#FFF',
            borderRadius: 8,
            border: '1px solid #E5E7EB'
          }}>
            <div>
              <label style={S.label}>Up to Quantity (ML)</label>
              <input
                type="number"
                style={S.input}
                value={rule.quantity_ml || ''}
                onChange={e => updateRule(0, 'quantity_ml', e.target.value)}
                placeholder="e.g., 500"
                min="0"
              />
              <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                Base unit for discount
              </div>
            </div>

            <div>
              <label style={S.label}>Discount % per unit</label>
              <input
                type="number"
                style={S.input}
                value={rule.discount_percent || ''}
                onChange={e => updateRule(0, 'discount_percent', e.target.value)}
                placeholder="e.g., 2"
                min="0"
                max="50"
                step="0.1"
              />
              <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                % off per {rule.quantity_ml || 'X'}ml unit
              </div>
            </div>
          </div>
        ))}
      </div>

      {discountRules.slice(0, 1).some(r => r.quantity_ml && r.discount_percent) && (
        <div style={{ marginTop: 12, padding: 12, background: '#E0F2FE', border: '1px solid #BAE6FD', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369A1', marginBottom: 6 }}>
            📋 Active Discount Rule (Cumulative):
          </div>
          {discountRules.slice(0, 1).filter(r => r.quantity_ml && r.discount_percent).map((rule) => (
            <div key="active-primary-discount-rule" style={{ fontSize: '0.75rem', color: '#0369A1', marginTop: 4 }}>
              • Every {rule.quantity_ml}ml unit: {rule.discount_percent}% discount
            </div>
          ))}
          <div style={{ fontSize: '0.6875rem', color: '#0369A1', marginTop: 8, fontStyle: 'italic' }}>
            The discount multiplies for larger quantities (max 50% total)
          </div>
        </div>
      )}
    </div>
  )
}

// Variants Generator Section
function VariantsGeneratorSection({ variantInput, variants, basePrice, discountRules, onChange }) {
  const [preview, setPreview] = useState(variants || [])
  const [showInput, setShowInput] = useState(false)

  const S = {
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
    btn: { padding: '10px 18px', background: '#CA2A31', border: 'none', borderRadius: 7, color: '#FFF', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif" }
  }

  // Calculate price based on quantity and discount rules
  const calculatePrice = (quantityStr, priceType = 'sale_price') => {
    const baseAmount = parseFloat(basePrice[priceType])
    const baseQty = parseFloat(basePrice.base_quantity_ml)
    
    if (!baseAmount || !baseQty) return null

    // Extract numeric quantity from string (e.g., "250ml" -> 250, "1L" -> 1000)
    let quantity = parseFloat(quantityStr.replace(/[^0-9.]/g, ''))
    if (!quantity) return baseAmount

    // Convert L to ml (e.g., "1L" -> 1000ml, "0.5L" -> 500ml)
    if (quantityStr.toLowerCase().includes('l') && !quantityStr.toLowerCase().includes('ml')) {
      quantity = quantity * 1000
    }

    // Calculate proportional price based on base quantity
    // Formula: (target_quantity / base_quantity) * base_price
    let calculatedPrice = (quantity / baseQty) * baseAmount

    // Apply CUMULATIVE/TIERED discount based on how many threshold units are in the quantity
    // Example: If rule is "up to 500ml = 2% off"
    //   - 500ml gets 2% off (1 unit of 500ml)
    //   - 1000ml gets 4% off (2 units of 500ml)
    //   - 2000ml gets 8% off (4 units of 500ml)
    
    let totalDiscountPercent = 0
    
    // Sort rules by quantity threshold (ascending) to apply them in order
    const sortedRules = discountRules.slice(0, 1)
      .filter(r => r.quantity_ml && r.discount_percent)
      .sort((a, b) => parseFloat(a.quantity_ml) - parseFloat(b.quantity_ml))
    
    for (const rule of sortedRules) {
      const threshold = parseFloat(rule.quantity_ml)
      const discountPerUnit = parseFloat(rule.discount_percent)
      
      // Calculate how many threshold units are in the current quantity
      // For example: 2000ml with 500ml threshold = 4 units
      const units = Math.floor(quantity / threshold)
      
      if (units > 0) {
        // Multiply the discount by the number of units
        // Example: 4 units × 2% = 8% total discount
        totalDiscountPercent += (units * discountPerUnit)
      }
    }

    // Cap the maximum discount at 50% to prevent negative or unrealistic prices
    totalDiscountPercent = Math.min(totalDiscountPercent, 50)

    // Apply the cumulative discount
    if (totalDiscountPercent > 0) {
      const discountAmount = (calculatedPrice * totalDiscountPercent) / 100
      calculatedPrice = calculatedPrice - discountAmount
    }

    return Math.round(calculatedPrice * 100) / 100
  }

  const handleSaveAndPreview = () => {
    if (!variantInput.trim()) {
      alert('Please enter variant sizes (comma-separated)')
      return
    }

    if (!basePrice.base_quantity_ml) {
      alert('Please set the Base Size/Quantity (ML) first')
      return
    }

    if (!basePrice.sale_price) {
      alert('Please set the base Sale Price first')
      return
    }

    // Parse comma-separated values
    const sizes = variantInput.split(',').map(s => s.trim()).filter(Boolean)
    
    // Always include the base variant first (using base_quantity_ml)
    const baseVariantName = `${basePrice.base_quantity_ml}ml`
    const allSizes = [baseVariantName, ...sizes.filter(s => s !== baseVariantName)] // Avoid duplicates
    
    // Calculate prices for each variant
    const calculatedVariants = allSizes.map(size => ({
      name: size,
      original_price: calculatePrice(size, 'original_price'),
      wholesale_price: calculatePrice(size, 'wholesale_price'),
      dealer_price: calculatePrice(size, 'dealer_price'),
      price: calculatePrice(size, 'sale_price')
    }))

    setPreview(calculatedVariants)
    onChange('variants', calculatedVariants)
  }

  return (
    <div style={{ marginTop: 20, padding: '20px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12 }}>
      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 4 }}>
        📦 Product Variants
      </div>
      <p style={{ fontSize: '0.8125rem', color: '#166534', marginBottom: 16, fontFamily: "'Inter', sans-serif" }}>
        Add different sizes/quantities for this product. Prices will be calculated automatically based on base price and the discount rule.
      </p>

      {!showInput ? (
        <button 
          type="button" 
          style={S.btn}
          onClick={() => setShowInput(true)}
        >
          <Plus size={16} />
          Add Variants
        </button>
      ) : (
        <div>
          <div style={{ marginBottom: 12 }}>
            <label style={S.label}>Enter Variant Sizes (comma-separated)</label>
            <input
              type="text"
              style={S.input}
              value={variantInput || ''}
              onChange={e => onChange('variant_input', e.target.value)}
              placeholder="e.g., 50ml, 100ml, 250ml, 500ml, 1L"
            />
            <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
              Separate each size with a comma. You can use ml, L, g, kg, etc.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              type="button" 
              style={S.btn}
              onClick={handleSaveAndPreview}
            >
              <CheckCircle size={16} />
              Save & Preview
            </button>
            <button 
              type="button" 
              style={{ ...S.btn, background: '#6B7280' }}
              onClick={() => {
                setShowInput(false)
                onChange('variant_input', '')
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Preview Section */}
      {preview.length > 0 && (
        <div style={{ marginTop: 20, padding: '16px', background: '#FFF', borderRadius: 8, border: '1px solid #E5E7EB' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000', marginBottom: 12, fontFamily: "'Inter', sans-serif" }}>
            ✓ Variant Preview (Calculated Prices)
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {preview.map((variant, idx) => (
              <div key={idx} style={{ 
                padding: '12px', 
                background: '#F9FAFB', 
                borderRadius: 6, 
                border: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif" }}>
                  {variant.name}
                </span>
                <div style={{ display: 'flex', gap: 16, fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif" }}>
                  {variant.original_price && (
                    <span>MRP: <span style={{ textDecoration: 'line-through' }}>₹{variant.original_price.toLocaleString('en-IN')}</span></span>
                  )}
                  <span style={{ fontWeight: 700, color: '#CA2A31', fontSize: '0.875rem' }}>
                    ₹{variant.price?.toLocaleString('en-IN') || 'N/A'}
                  </span>
                  {variant.wholesale_price && (
                    <span>W: ₹{variant.wholesale_price.toLocaleString('en-IN')}</span>
                  )}
                  {variant.dealer_price && (
                    <span>WS: ₹{variant.dealer_price.toLocaleString('en-IN')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button 
            type="button" 
            style={{ ...S.btn, marginTop: 12, background: '#10B981' }}
            onClick={() => setShowInput(true)}
          >
            <Edit2 size={14} />
            Edit Variants
          </button>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// OLD VARIANTS EDITOR (DEPRECATED - TO BE REMOVED)
// ─────────────────────────────────────────────
function VariantsEditor({ variants, hasVariants, onChange }) {
  const S = {
    label: { fontSize: '0.75rem', fontWeight: 600, color: '#333', fontFamily: "'Inter', sans-serif", marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", color: '#000', background: '#FFF', outline: 'none', boxSizing: 'border-box' },
    card: { background: '#FAFAFA', border: '1px solid #F0F0F0', borderRadius: 10, padding: '16px', marginBottom: 12, position: 'relative' },
    removeBtn: { position: 'absolute', top: 12, right: 12, background: '#FEE2E2', color: '#DC2626', border: 'none', borderRadius: 6, padding: '6px 10px', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 },
    addBtn: { background: '#CA2A31', color: '#FFF', border: 'none', borderRadius: 7, padding: '10px 16px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif" },
  }

  // Only render if variants are enabled
  if (!hasVariants) return null

  const variantsList = variants || []

  const addVariant = () => {
    onChange('variants', [...variantsList, { 
      name: '', 
      original_price: '', 
      price: '', 
      wholesale_price: '', 
      dealer_price: '' 
    }])
  }

  const updateVariant = (index, field, value) => {
    const updated = [...variantsList]
    updated[index] = { ...updated[index], [field]: value }
    onChange('variants', updated)
  }

  const removeVariant = (index) => {
    const updated = variantsList.filter((_, i) => i !== index)
    onChange('variants', updated)
  }

  return (
    <div style={{ marginTop: 24, padding: '20px', background: '#FEFEFE', border: '1px solid #E5E5E5', borderRadius: 12 }}>
      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif", marginBottom: 16 }}>
        Add Product Variants
      </div>

      {variantsList.length === 0 && (
        <div style={{ padding: 20, background: '#FFF9E6', border: '1px solid #FDE68A', borderRadius: 10, marginBottom: 16, textAlign: 'center' }}>
          <p style={{ fontSize: '0.875rem', color: '#92400E', fontFamily: "'Inter', sans-serif" }}>
            No variants added yet. Click "Add Variant" below to create size options.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
        {variantsList.map((variant, idx) => (
              <div key={idx} style={S.card}>
                <button
                  type="button"
                  style={S.removeBtn}
                  onClick={() => removeVariant(idx)}
                >
                  ✕ Remove
                </button>

                <div style={{ paddingRight: 90 }}>
                  {/* Variant Name */}
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ ...S.label, fontSize: '0.875rem', fontWeight: 700, color: '#000' }}>
                      Variant #{idx + 1} - Size/Name *
                    </label>
                    <input
                      type="text"
                      style={{ ...S.input, fontWeight: 600 }}
                      value={variant.name || ''}
                      onChange={e => updateVariant(idx, 'name', e.target.value)}
                      placeholder="e.g., 50ml, 100g, Small, Medium"
                      required
                    />
                    <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                      Enter the size or variant name that customers will see
                    </div>
                  </div>

                  {/* Pricing Grid */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
                    gap: 12,
                    padding: '12px',
                    background: '#FFF',
                    borderRadius: 8,
                    border: '1px solid #E0E0E0'
                  }}>
                    <div>
                      <label style={S.label}>
                        Original Price (₹)
                      </label>
                      <input
                        type="number"
                        style={S.input}
                        value={variant.original_price || ''}
                        onChange={e => updateVariant(idx, 'original_price', e.target.value)}
                        placeholder="e.g., 1000"
                        min="0"
                        step="0.01"
                      />
                      <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                        Crossed-out price
                      </div>
                    </div>

                    <div>
                      <label style={S.label}>
                        Sales Price (₹) *
                      </label>
                      <input
                        type="number"
                        style={S.input}
                        value={variant.price || ''}
                        onChange={e => updateVariant(idx, 'price', e.target.value)}
                        placeholder="e.g., 900"
                        min="0"
                        step="0.01"
                        required
                      />
                      <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                        Normal user price
                      </div>
                    </div>

                    <div>
                      <label style={S.label}>
                        Wholesaler Price (₹)
                      </label>
                      <input
                        type="number"
                        style={S.input}
                        value={variant.wholesale_price || ''}
                        onChange={e => updateVariant(idx, 'wholesale_price', e.target.value)}
                        placeholder="e.g., 850"
                        min="0"
                        step="0.01"
                      />
                      <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                        For wholesalers
                      </div>
                    </div>

                    <div>
                      <label style={S.label}>
                        Workshop Price (₹)
                      </label>
                      <input
                        type="number"
                        style={S.input}
                        value={variant.dealer_price || ''}
                        onChange={e => updateVariant(idx, 'dealer_price', e.target.value)}
                        placeholder="e.g., 800"
                        min="0"
                        step="0.01"
                      />
                      <div style={{ fontSize: '0.6875rem', color: '#999', marginTop: 4 }}>
                        For workshops
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

      <button type="button" style={S.addBtn} onClick={addVariant}>
        <Plus size={16} />
        Add Variant
      </button>

      {/* Preview */}
      {variantsList.length > 0 && (
            <div style={{ marginTop: 16, padding: 12, background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369A1', marginBottom: 8 }}>
                ✓ Variants that will appear on product page:
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {variantsList.filter(v => v.name && v.price).map((variant, idx) => (
                  <span key={idx} style={{ fontSize: '0.75rem', background: '#FFF', padding: '6px 12px', borderRadius: 6, border: '1px solid #E0E0E0', fontFamily: "'Inter', sans-serif" }}>
                    {variant.name} - ₹{parseFloat(variant.price).toLocaleString('en-IN')}
                    {variant.wholesale_price && ` (W: ₹${parseFloat(variant.wholesale_price).toLocaleString('en-IN')})`}
                  </span>
                ))}
              </div>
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

  // Generate SKU code from subcategory or category name
  const generateCodeFromName = (name) => {
    if (!name) return ''
    // Split by spaces and take first letter of each word, limit to 2-5 chars
    const words = name.trim().toUpperCase().split(/\s+/)
    if (words.length === 1) {
      // Single word: take first 2-3 characters
      return words[0].substring(0, Math.min(3, words[0].length))
    }
    // Multiple words: take first letter of each word
    return words.map(w => w[0]).join('').substring(0, 5)
  }

  // Auto-generate SKU based on subcategory selection
  const generateSKU = async (subcategoryId, categoryName) => {
    try {
      let codePrefix = ''
      
      if (subcategoryId) {
        // Find the subcategory
        const subcategory = allSubcategories.find(s => s.id === subcategoryId)
        if (subcategory) {
          // Prefer the canonical business code for these subcategories. This also
          // keeps new SKUs correct while an older API/cache still returns a legacy code.
          codePrefix = getCanonicalSubcategoryCode(subcategory.name)
            || subcategory.subcategory_code
            || generateCodeFromName(subcategory.name)
        }
      } else if (categoryName) {
        // No subcategory selected, use category code
        const category = dbCategories.find(c => c.name === categoryName)
        if (category && category.category_code) {
          codePrefix = category.category_code
        } else {
          codePrefix = generateCodeFromName(categoryName)
        }
      }

      if (!codePrefix) return ''

      // Count existing products with this subcategory (or category if no subcategory)
      let query = supabase.from('products').select('custom_id', { count: 'exact' })
      
      if (subcategoryId) {
        query = query.eq('subcategory_id', subcategoryId)
      } else if (categoryName) {
        query = query.eq('category', categoryName).is('subcategory_id', null)
      }

      const { data, count } = await query
      
      // Find the highest number used with this prefix
      let maxNum = 0
      if (data && data.length > 0) {
        data.forEach(p => {
          if (p.custom_id && p.custom_id.startsWith(codePrefix + '-')) {
            const numPart = p.custom_id.split('-').pop()
            const num = parseInt(numPart)
            if (!isNaN(num) && num > maxNum) {
              maxNum = num
            }
          }
        })
      }

      // Generate next number with leading zeros
      const nextNum = (maxNum + 1).toString().padStart(3, '0')
      return `${codePrefix}-${nextNum}`
    } catch (err) {
      console.error('Error generating SKU:', err)
      return ''
    }
  }

  // Generate Product ID from category code + SKU
  const generateProductId = (categoryName, sku) => {
    if (!categoryName || !sku || !sku.trim()) return ''
    const category = categories.find(c => c.name === categoryName)
    if (!category || !category.category_code) return ''
    return `${category.category_code}-${sku.trim()}`
  }

  // Auto-generate SKU when subcategory or category changes
  useEffect(() => {
    const autoGenerateSKU = async () => {
      // For NEW products: auto-generate if no custom SKU entered yet
      // For EXISTING products: only regenerate if user changes subcategory/category
      const isNewProduct = !form.id
      
      // Wait for data to load
      if (allSubcategories.length === 0 && dbCategories.length === 0) return
      
      // For new products: generate if we have category and no SKU
      // For existing products: allow regeneration by clearing the SKU field
      if (isNewProduct || !form.custom_id) {
        if (form.subcategory_id || form.category) {
          const generatedSKU = await generateSKU(form.subcategory_id, form.category)
          if (generatedSKU) {
            setField('custom_id', generatedSKU)
          }
        }
      }
    }
    
    autoGenerateSKU()
  }, [form.subcategory_id, form.category])  // Triggers when either changes

  // Auto-generate Product ID when category or SKU changes
  useEffect(() => {
    if (form.category && form.custom_id && categories.length > 0) {
      const generatedId = generateProductId(form.category, form.custom_id)
      if (generatedId && generatedId !== form.display_product_id) {
        setForm(f => ({ ...f, display_product_id: generatedId }))
      }
    }
  }, [form.category, form.custom_id, categories])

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

  // Recalculate stored variants whenever an admin changes the base pricing or
  // discount rule while editing an existing product. Variant generation only
  // runs when variants are first created, so this keeps saved variants in sync
  // with later price changes too.
  useEffect(() => {
    if (!form.variants?.length) return

    const recalculated = recalculateExistingVariants(form.variants, form.base_price, form.discount_rules)
    const changed = recalculated.some((variant, index) => {
      const current = form.variants[index]
      return ['original_price', 'wholesale_price', 'dealer_price', 'price']
        .some((field) => Number(variant[field]) !== Number(current[field]))
    })

    if (changed) setForm((current) => ({ ...current, variants: recalculated }))
  }, [form.base_price, form.discount_rules])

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
    
    // Validate base price
    if (!form.base_price?.base_quantity_ml) {
      return toast.error('Base Size/Quantity (ML) is required')
    }
    if (!form.base_price?.sale_price) {
      return toast.error('Base Sale Price is required')
    }
    
    // Auto-generate SKU if not present (for products without subcategory)
    if (!form.custom_id && form.category) {
      const generatedSKU = await generateSKU(form.subcategory_id, form.category)
      if (generatedSKU) {
        setField('custom_id', generatedSKU)
        // Also update the form object directly for this save
        form.custom_id = generatedSKU
      }
    }
    
    // Auto-generate Product ID if SKU is present but Product ID is missing
    if (form.custom_id && form.category && !form.display_product_id) {
      const generatedId = generateProductId(form.category, form.custom_id)
      if (generatedId) {
        setField('display_product_id', generatedId)
        // Also update the form object directly for this save
        form.display_product_id = generatedId
      }
    }
    
    setSaving(true)

    try {
      // Build product data — NEW STRUCTURE
      const buildData = (includeOptional = true) => {
        // Use base sale price as the main price
        const basePrice = parseFloat(form.base_price.sale_price)
        
        return {
          name: form.name.trim(),
          description: form.description || null,
          price: basePrice, // Main price from base pricing
          category: form.category,
          stock: parseInt(form.stock) || 0,
          images: form.images.filter(Boolean),
          tags: form.tags || [],
          size: form.size || null,
          hsn_code: form.hsn_code || '32089090',
          usage_steps: form.usageSteps && form.usageSteps.length > 0 ? form.usageSteps : [],
          social_media_links: form.social_media_links || { instagram: null, facebook: null, youtube: null },
          
          // NEW: Store base pricing structure
          base_price: form.base_price,
          
          // NEW: Store discount rules
          discount_rules: (form.discount_rules || []).slice(0, 1),
          
          // NEW: Store calculated variants
          variants: form.variants || [],
          
          sku: form.sku || null, // Always include SKU - required for image uploads
          ...(includeOptional && {
            original_price:  form.base_price?.original_price ? parseFloat(form.base_price.original_price)  : null,
            wholesale_price: form.base_price?.wholesale_price ? parseFloat(form.base_price.wholesale_price) : null,
            dealer_price:    form.base_price?.dealer_price    ? parseFloat(form.base_price.dealer_price)    : null,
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
        };
      }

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
    <div style={S.overlay}>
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
                
                {/* Product Name and Basic Info */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={S.label}>Product Name *</label>
                    <input style={S.input} value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Pearl Blue Metallic" required />
                  </div>

                  <div>
                    <label style={S.label}>Category *</label>
                    <select style={S.input} value={form.category} onChange={e => { setField('category', e.target.value); setField('subcategory_id', '') }}>
                      {categories.map(c => <option key={c.name} value={c.name}>{c.name} {c.category_code && `(${c.category_code})`}</option>)}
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
                    <label style={S.label}>
                      SKU / Custom ID <span style={{ color: '#888', fontWeight: 400 }}>(auto-generated, or enter custom)</span>
                    </label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input 
                        style={{ ...S.input, flex: 1 }} 
                        value={form.custom_id} 
                        onChange={e => setField('custom_id', e.target.value)} 
                        placeholder="Auto-generates from subcategory (or enter custom)"
                      />
                      {form.id && (form.subcategory_id || form.category) && (
                        <button
                          type="button"
                          onClick={async () => {
                            const newSKU = await generateSKU(form.subcategory_id, form.category)
                            if (newSKU) {
                              setField('custom_id', newSKU)
                              toast.success('SKU regenerated!')
                            }
                          }}
                          style={{
                            padding: '8px 12px',
                            background: '#2563EB',
                            color: '#FFF',
                            border: 'none',
                            borderRadius: 6,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            fontWeight: 600,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          🔄 Regenerate
                        </button>
                      )}
                    </div>
                    {form.custom_id && form.category && (
                      <div style={{ fontSize: '0.6875rem', color: '#16A34A', marginTop: 4, fontFamily: "'Inter', sans-serif" }}>
                        ✓ Product ID will be: <strong style={{ fontFamily: "'Courier New', monospace" }}>
                          {generateProductId(form.category, form.custom_id) || 'N/A'}
                        </strong>
                      </div>
                    )}
                    {!form.custom_id && form.category && (
                      <div style={{ fontSize: '0.6875rem', color: '#2563EB', marginTop: 4, fontFamily: "'Inter', sans-serif" }}>
                        💡 Select a subcategory to auto-generate SKU, or type manually
                      </div>
                    )}
                  </div>

                  {/* Product ID - Auto-generated */}
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={S.label}>
                      Product ID <span style={{ color: '#888', fontWeight: 400 }}>(Auto-generated)</span>
                    </label>
                    {form.display_product_id ? (
                      <div style={{ 
                        padding: '12px 16px', 
                        background: '#F0FDF4', 
                        border: '2px solid #86EFAC', 
                        borderRadius: 8, 
                        fontFamily: "'Courier New', monospace", 
                        fontSize: '1.125rem', 
                        fontWeight: 700, 
                        color: '#16A34A',
                        textAlign: 'center',
                        letterSpacing: '0.05em'
                      }}>
                        {form.display_product_id}
                      </div>
                    ) : (
                      <div style={{ 
                        padding: '12px 16px', 
                        background: '#FFF9E6', 
                        border: '1px dashed #FDE68A', 
                        borderRadius: 8, 
                        fontSize: '0.8125rem', 
                        color: '#92400E',
                        textAlign: 'center',
                        fontFamily: "'Inter', sans-serif"
                      }}>
                        {!form.category ? 'Select a category first' : 'SKU will auto-generate when you select a subcategory or save'}
                      </div>
                    )}
                    <div style={{ fontSize: '0.6875rem', color: '#888', marginTop: 6, fontFamily: "'Inter', sans-serif", textAlign: 'center' }}>
                      Format: <strong>CATEGORY_CODE-SKU</strong> (e.g., XK-HX-001)
                    </div>
                  </div>
                </div>

                {/* NEW: Base Pricing Section - Hidden for Accessories */}
                {form.category !== 'Accessories' && (
                  <BasePricingSection
                    basePrice={form.base_price || { original_price: '', wholesale_price: '', dealer_price: '', sale_price: '' }}
                    onChange={(key, val) => setField(key, val)}
                  />
                )}

                {/* NEW: Discount Rule Section - Hidden for Accessories */}
                {form.category !== 'Accessories' && (
                  <DiscountRulesSection
                    discountRules={form.discount_rules || [{ quantity_ml: '', discount_percent: '' }]}
                    onChange={(key, val) => setField(key, val)}
                  />
                )}

                {/* NEW: Variants Generator Section - Hidden for Accessories */}
                {form.category !== 'Accessories' && (
                  <VariantsGeneratorSection
                    variantInput={form.variant_input || ''}
                    variants={form.variants || []}
                  basePrice={form.base_price || { original_price: '', wholesale_price: '', dealer_price: '', sale_price: '' }}
                  discountRules={form.discount_rules || [{ quantity_ml: '', discount_percent: '' }]}
                  onChange={(key, val) => setField(key, val)}
                />
                )}

                {/* Rest of the form fields */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  
                  {/* INVENTORY FIELDS */}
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
                <SocialMediaLinksEditor
                  socialMediaLinks={form.social_media_links}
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
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadResults, setUploadResults] = useState(null)
  const fileInputRef = useRef(null)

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
      social_media_links: product.social_media_links || { instagram: '', facebook: '', youtube: '' },
    })
    setShowForm(true)
  }

  const handleDelete = (id, name) => {
    setDeleteConfirmation({ type: 'single', id, name })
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

  const handleBulkDelete = () => {
    const count = selected.size
    if (!count) return
    setDeleteConfirmation({ type: 'bulk', count })
  }

  const confirmDelete = async () => {
    if (!deleteConfirmation) return
    const confirmation = deleteConfirmation
    setDeleteConfirmation(null)

    if (confirmation.type === 'single') {
      setDeleting(confirmation.id)
      const { error } = await supabase.from('products').delete().eq('id', confirmation.id)
      if (error) toast.error(error.message)
      else { toast.success('Product deleted'); onRefresh() }
      setDeleting(null)
      return
    }

    setBulkDeleting(true)
    const ids = [...selected]
    const { error } = await supabase.from('products').delete().in('id', ids)
    if (error) toast.error(error.message)
    else { toast.success(`${confirmation.count} product${confirmation.count > 1 ? 's' : ''} deleted`); setSelected(new Set()); onRefresh() }
    setBulkDeleting(false)
  }

  const handleDownloadTemplate = async () => {
    try {
      await productsAPI.downloadTemplate()
      toast.success('Template downloaded successfully')
    } catch (error) {
      toast.error(error.message || 'Failed to download template')
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      toast.error('Please select an Excel file (.xlsx or .xls)')
      return
    }

    setUploading(true)
    setUploadResults(null)

    try {
      const results = await productsAPI.uploadExcel(file)
      setUploadResults(results)
      
      if (results.success > 0) {
        toast.success(`Successfully imported ${results.success} product${results.success > 1 ? 's' : ''}`)
        onRefresh()
      }
      
      if (results.failed > 0) {
        toast.error(`${results.failed} product${results.failed > 1 ? 's' : ''} failed to import`)
      }
    } catch (error) {
      toast.error(error.message || 'Failed to upload Excel file')
      setUploadResults(null)
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div>
      {deleteConfirmation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirmation-title"
          onClick={e => { if (e.target === e.currentTarget && !deleting && !bulkDeleting) setDeleteConfirmation(null) }}
          style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0, 0, 0, 0.58)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
        >
          <div style={{ width: '100%', maxWidth: 440, background: '#FFFFFF', borderRadius: 14, border: '1px solid #E5E5E5', boxShadow: '0 24px 70px rgba(0, 0, 0, 0.28)', overflow: 'hidden' }}>
            <div style={{ height: 5, background: '#CA2A31' }} />
            <div style={{ padding: '24px 24px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ width: 42, height: 42, flexShrink: 0, borderRadius: '50%', background: '#FFF0F0', color: '#CA2A31', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertCircle size={22} />
                </div>
                <div>
                  <h3 id="delete-confirmation-title" style={{ margin: 0, color: '#111111', fontFamily: "'Rajdhani', sans-serif", fontSize: '1.25rem', fontWeight: 700 }}>
                    Confirm Product Deletion
                  </h3>
                  <p style={{ margin: '8px 0 0', color: '#555555', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem', lineHeight: 1.55 }}>
                    {deleteConfirmation.type === 'single'
                      ? <>Delete <strong style={{ color: '#111111' }}>“{deleteConfirmation.name}”</strong>?</>
                      : <>Delete <strong style={{ color: '#111111' }}>{deleteConfirmation.count} selected product{deleteConfirmation.count > 1 ? 's' : ''}</strong>?</>}
                    <br />This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div style={{ padding: '14px 24px 20px', display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #F0F0F0', background: '#FAFAFA' }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                disabled={deleting || bulkDeleting}
                style={{ padding: '9px 18px', border: '1px solid #D8D8D8', borderRadius: 7, background: '#FFFFFF', color: '#555555', fontFamily: "'Inter', sans-serif", fontSize: '0.8125rem', fontWeight: 600, cursor: deleting || bulkDeleting ? 'not-allowed' : 'pointer', opacity: deleting || bulkDeleting ? 0.6 : 1 }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting || bulkDeleting}
                style={{ padding: '9px 18px', border: 'none', borderRadius: 7, background: deleting || bulkDeleting ? '#E6A0A3' : '#CA2A31', color: '#FFFFFF', fontFamily: "'Inter', sans-serif", fontSize: '0.8125rem', fontWeight: 700, cursor: deleting || bulkDeleting ? 'not-allowed' : 'pointer', minWidth: 92 }}
              >
                {deleting || bulkDeleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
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
          {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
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

      {/* Bulk Upload Section */}
      <div style={{ background: '#F8FAFC', border: '2px dashed #CBD5E1', borderRadius: 12, padding: '20px 24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: '1 1 auto', minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Upload size={18} style={{ color: '#CA2A31' }} />
              <h3 style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.9375rem', fontWeight: 700, color: '#000000', margin: 0 }}>
                Bulk Product Upload
              </h3>
            </div>
            <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.8125rem', color: '#64748B', margin: 0 }}>
              Upload multiple products at once using our Excel template. Download the template, fill in your product details, and upload the file.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
            <button
              onClick={handleDownloadTemplate}
              style={{ padding: '9px 16px', background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 7, color: '#475569', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif", transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#CA2A31'; e.currentTarget.style.color = '#CA2A31' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#475569' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download Template
            </button>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              style={{ padding: '9px 16px', background: uploading ? '#94A3B8' : '#CA2A31', border: 'none', borderRadius: 7, color: '#FFFFFF', fontSize: '0.8125rem', fontWeight: 600, cursor: uploading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Inter', sans-serif", opacity: uploading ? 0.7 : 1, transition: 'all 0.2s' }}
              onMouseEnter={e => { if (!uploading) e.currentTarget.style.background = '#B02329' }}
              onMouseLeave={e => { if (!uploading) e.currentTarget.style.background = '#CA2A31' }}
            >
              <Upload size={14} />
              {uploading ? 'Uploading...' : 'Upload Excel'}
            </button>
          </div>
        </div>

        {/* Upload Results */}
        {uploadResults && (
          <div style={{ marginTop: 16, padding: 16, background: '#FFFFFF', borderRadius: 8, border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: uploadResults.errors?.length > 0 ? 12 : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={18} style={{ color: '#3B82F6' }} />
                </div>
                <div>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', color: '#64748B', margin: 0 }}>Total</p>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '1.125rem', fontWeight: 700, color: '#000000', margin: 0 }}>{uploadResults.total}</p>
                </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle size={18} style={{ color: '#10B981' }} />
                </div>
                <div>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', color: '#64748B', margin: 0 }}>Success</p>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '1.125rem', fontWeight: 700, color: '#10B981', margin: 0 }}>{uploadResults.success}</p>
                </div>
              </div>
              
              {uploadResults.failed > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertCircle size={18} style={{ color: '#EF4444' }} />
                  </div>
                  <div>
                    <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', color: '#64748B', margin: 0 }}>Failed</p>
                    <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '1.125rem', fontWeight: 700, color: '#EF4444', margin: 0 }}>{uploadResults.failed}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Error Details */}
            {uploadResults.errors?.length > 0 && (
              <div style={{ marginTop: 12, padding: 12, background: '#FEF2F2', borderRadius: 6, border: '1px solid #FEE2E2' }}>
                <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', fontWeight: 600, color: '#DC2626', marginBottom: 8 }}>
                  Errors Found:
                </p>
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {uploadResults.errors.map((err, idx) => (
                    <div key={idx} style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', color: '#991B1B', padding: '6px 0', borderBottom: idx < uploadResults.errors.length - 1 ? '1px solid #FEE2E2' : 'none' }}>
                      <span style={{ fontWeight: 600 }}>Row {err.row}</span>
                      {err.product && <span> - {err.product}</span>}: {err.error}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <button
              onClick={() => setUploadResults(null)}
              style={{ marginTop: 12, padding: '6px 12px', background: 'transparent', border: '1px solid #E2E8F0', borderRadius: 6, color: '#64748B', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}
            >
              Clear Results
            </button>
          </div>
        )}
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
                {['Product', 'Category', 'Subcategory', 'Price', 'Stock', ''].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase', borderBottom: '1px solid #F0F0F0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: '#AAAAAA', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>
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
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
                          {p.display_product_id && (
                            <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#CA2A31', fontFamily: "'Courier New', monospace", background: '#FFF0F0', padding: '1px 6px', borderRadius: 4 }}>
                              {p.display_product_id}
                            </span>
                          )}
                          {p.custom_id && (
                            <span style={{ fontSize: '0.6875rem', color: '#888888', fontFamily: "'Inter', sans-serif" }}>
                              SKU: {p.custom_id}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555555', fontFamily: "'Inter', sans-serif" }}>{p.category}</td>
                  <td style={{ padding: '12px 16px', fontSize: '0.75rem', color: '#777777', fontFamily: "'Inter', sans-serif" }}>
                    {p.subcategory || <span style={{ color: '#BBBBBB', fontStyle: 'italic' }}>—</span>}
                  </td>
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
      supabase.from('categories').select('id, name, slug, category_code, is_active, sort_order').eq('is_active', true).order('sort_order'),
    ])
    if (prodsRes.data) setProducts(prodsRes.data)
    if (ordersRes.data) setOrders(ordersRes.data)
    if (catsRes.data?.length) setCategories(catsRes.data)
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
