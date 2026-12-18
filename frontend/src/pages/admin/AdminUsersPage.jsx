import { useState, useEffect, useCallback } from 'react'
import { Helmet } from 'react-helmet-async'
import { Search, Shield, ShieldOff, User, Mail, Calendar } from 'lucide-react'
import KKAdminLayout from '../../components/admin/KKAdminLayout'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

async function apiFetch(path, options = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token}`,
      ...options.headers,
    },
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message || json.error || 'Request failed')
  return json
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [updating, setUpdating] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [{ data }, { data: { user } }] = await Promise.all([
        apiFetch('/admin/users'),
        supabase.auth.getUser(),
      ])
      setUsers(data || [])
      setCurrentUserId(user?.id)
    } catch (err) {
      toast.error(err.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleRoleChange = async (user, newRole) => {
    if (updating) return
    const action = newRole === 'admin' ? 'promote' : 'demote'
    if (!window.confirm(`${action === 'promote' ? 'Promote' : 'Remove admin from'} "${user.email}"?`)) return
    setUpdating(user.id)
    try {
      await apiFetch(`/admin/users/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      })
      toast.success(`${user.email} is now ${newRole === 'admin' ? 'an admin' : 'a regular user'}. The user may need to refresh their browser.`)
      setUsers(list => list.map(u => u.id === user.id ? { ...u, role: newRole } : u))
      
      // Reload the full user list to ensure sync
      await load()
    } catch (err) {
      toast.error(err.message || 'Failed to update role')
    } finally {
      setUpdating(null)
    }
  }

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    const matchSearch = !q || u.email?.toLowerCase().includes(q) || u.full_name?.toLowerCase().includes(q)
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  const adminCount = users.filter(u => u.role === 'admin').length

  const S = {
    card: { background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' },
    input: { padding: '8px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", color: '#000', outline: 'none' },
  }

  return (
    <>
      <Helmet><title>User Management | Admin | Kustom Koats</title></Helmet>
      <KKAdminLayout>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.5rem', fontWeight: 700, color: '#000', margin: 0 }}>User Management</h1>
            <p style={{ fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif", marginTop: 2 }}>
              Manage admin access for registered users.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ padding: '6px 14px', background: '#FEF2F2', borderRadius: 8, fontSize: '0.8125rem', color: '#CA2A31', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>
              {adminCount} admin{adminCount !== 1 ? 's' : ''}
            </div>
            <div style={{ padding: '6px 14px', background: '#F5F5F5', borderRadius: 8, fontSize: '0.8125rem', color: '#666', fontFamily: "'Inter', sans-serif" }}>
              {users.length} total users
            </div>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input
              style={{ ...S.input, paddingLeft: 32, width: '100%', boxSizing: 'border-box' }}
              placeholder="Search by email or name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            style={{ ...S.input, background: '#FFF', cursor: 'pointer' }}
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="admin">Admins only</option>
            <option value="customer">Customers only</option>
            <option value="wholesaler">Wholesalers only</option>
          </select>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <div style={{ width: 32, height: 32, border: '3px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : (
          <div style={S.card}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
              <thead>
                <tr style={{ background: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
                  {['User', 'Email', 'Role', 'Joined', 'Last Sign In', 'Action'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#AAA', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>
                    {search || roleFilter ? 'No users match your filters.' : 'No users found.'}
                  </td></tr>
                ) : filtered.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #F8F8F8' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                    {/* User */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: u.role === 'admin' ? '#FEF2F2' : '#F5F5F5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {u.role === 'admin'
                            ? <Shield size={16} style={{ color: '#CA2A31' }} />
                            : <User size={16} style={{ color: '#999' }} />}
                        </div>
                        <div>
                          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#000', fontFamily: "'Inter', sans-serif", margin: 0 }}>
                            {u.full_name || '—'}
                            {u.id === currentUserId && (
                              <span style={{ marginLeft: 6, fontSize: '0.625rem', background: '#EFF6FF', color: '#2563EB', padding: '1px 6px', borderRadius: 999, fontWeight: 600 }}>You</span>
                            )}
                          </p>
                          {u.phone && <p style={{ fontSize: '0.6875rem', color: '#AAA', fontFamily: "'Inter', sans-serif", margin: 0 }}>{u.phone}</p>}
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8125rem', color: '#555', fontFamily: "'Inter', sans-serif" }}>
                        <Mail size={12} style={{ color: '#CCC', flexShrink: 0 }} />
                        {u.email}
                      </div>
                    </td>

                    {/* Role badge */}
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        fontSize: '0.6875rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999,
                        fontFamily: "'Inter', sans-serif",
                        background: u.role === 'admin' ? '#FEF2F2' : '#F5F5F5',
                        color: u.role === 'admin' ? '#CA2A31' : '#666',
                      }}>
                        {u.role === 'admin' ? '⚡ Admin' : 'User'}
                      </span>
                    </td>

                    {/* Joined */}
                    <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif" }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={11} style={{ color: '#CCC' }} />
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN') : '—'}
                      </div>
                    </td>

                    {/* Last sign in */}
                    <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif" }}>
                      {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString('en-IN') : 'Never'}
                    </td>

                    {/* Action */}
                    <td style={{ padding: '12px 16px' }}>
                      {u.role === 'admin' ? (
                        <button
                          onClick={() => handleRoleChange(u, 'customer')}
                          disabled={updating === u.id || u.id === currentUserId}
                          title={u.id === currentUserId ? "Can't demote yourself" : 'Remove admin access'}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '6px 12px', border: '1px solid #FCA5A5', borderRadius: 6,
                            background: 'none', cursor: (updating === u.id || u.id === currentUserId) ? 'not-allowed' : 'pointer',
                            color: '#EF4444', fontSize: '0.75rem', fontFamily: "'Inter', sans-serif", fontWeight: 600,
                            opacity: (updating === u.id || u.id === currentUserId) ? 0.5 : 1,
                          }}
                        >
                          <ShieldOff size={13} />
                          {updating === u.id ? 'Saving…' : 'Remove Admin'}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleRoleChange(u, 'admin')}
                          disabled={updating === u.id}
                          title="Grant admin access"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '6px 12px', border: '1px solid #CA2A31', borderRadius: 6,
                            background: 'none', cursor: updating === u.id ? 'not-allowed' : 'pointer',
                            color: '#CA2A31', fontSize: '0.75rem', fontFamily: "'Inter', sans-serif", fontWeight: 600,
                            opacity: updating === u.id ? 0.5 : 1,
                          }}
                        >
                          <Shield size={13} />
                          {updating === u.id ? 'Saving…' : 'Make Admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </KKAdminLayout>
    </>
  )
}
