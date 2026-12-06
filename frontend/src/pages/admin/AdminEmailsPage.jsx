import { useState, useEffect, useCallback } from 'react'
import { Helmet } from 'react-helmet-async'
import { 
  Mail, Send, AlertCircle, CheckCircle, Clock, RefreshCw, 
  Search, Filter, Zap, TrendingUp, Users, Activity 
} from 'lucide-react'
import KKAdminLayout from '../../components/admin/KKAdminLayout'
import { emailService } from '../../services/emailService'
import toast from 'react-hot-toast'

export default function AdminEmailsPage() {
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview') // overview, logs, queue
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [retrying, setRetrying] = useState(null)
  const [testEmail, setTestEmail] = useState('')
  const [sendingTest, setSendingTest] = useState(false)
  const [testingConnection, setTestingConnection] = useState(false)
  const [processingQueue, setProcessingQueue] = useState(false)
  const [processorStatus, setProcessorStatus] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [statsData, logsData, queueData, statusData] = await Promise.all([
        emailService.getStats(),
        emailService.getLogs({ limit: 50 }),
        emailService.getQueue({ limit: 20 }),
        emailService.getProcessorStatus(),
      ])
      setStats(statsData.data || statsData)
      setLogs(logsData.data || logsData)
      setQueue(queueData.data || queueData)
      setProcessorStatus(statusData.data || statusData)
    } catch (err) {
      toast.error(err.message || 'Failed to load email data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleRetry = async (emailId) => {
    if (retrying) return
    if (!window.confirm('Retry sending this email?')) return
    setRetrying(emailId)
    try {
      await emailService.retryEmail(emailId)
      toast.success('Email queued for retry')
      await loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to retry email')
    } finally {
      setRetrying(null)
    }
  }

  const handleTestConnection = async () => {
    if (testingConnection) return
    setTestingConnection(true)
    try {
      const result = await emailService.testConnection()
      if (result.success) {
        toast.success('SMTP connection verified successfully ✓')
      } else {
        toast.error('SMTP connection failed')
      }
    } catch (err) {
      toast.error(err.message || 'Failed to test connection')
    } finally {
      setTestingConnection(false)
    }
  }

  const handleSendTest = async (e) => {
    e.preventDefault()
    if (sendingTest || !testEmail) return
    setSendingTest(true)
    try {
      await emailService.sendTestEmail(testEmail)
      toast.success(`Test email sent to ${testEmail}`)
      setTestEmail('')
    } catch (err) {
      toast.error(err.message || 'Failed to send test email')
    } finally {
      setSendingTest(false)
    }
  }

  const handleProcessQueue = async () => {
    if (processingQueue) return
    setProcessingQueue(true)
    try {
      const result = await emailService.processQueue()
      toast.success(result.message || 'Queue processing triggered')
      await loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to process queue')
    } finally {
      setProcessingQueue(false)
    }
  }

  const filteredLogs = logs.filter(log => {
    const matchStatus = !statusFilter || log.status === statusFilter
    const matchType = !typeFilter || log.email_type === typeFilter
    const matchSearch = !search || 
      log.recipient?.toLowerCase().includes(search.toLowerCase()) ||
      log.subject?.toLowerCase().includes(search.toLowerCase()) ||
      log.email_type?.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchType && matchSearch
  })

  const S = {
    card: { background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden', padding: 20 },
    statCard: { background: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: 12, padding: 16, flex: 1, minWidth: 200 },
    input: { padding: '8px 12px', border: '1px solid #E0E0E0', borderRadius: 7, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", color: '#000', outline: 'none', boxSizing: 'border-box' },
    button: { padding: '8px 16px', border: 'none', borderRadius: 7, fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' },
    tab: { padding: '10px 20px', border: 'none', background: 'none', fontSize: '0.8125rem', fontFamily: "'Inter', sans-serif", fontWeight: 600, cursor: 'pointer', borderBottom: '2px solid transparent', transition: 'all 0.2s' },
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'sent': return { bg: '#DCFCE7', text: '#16A34A' }
      case 'failed': return { bg: '#FEE2E2', text: '#DC2626' }
      case 'pending': return { bg: '#FEF3C7', text: '#D97706' }
      case 'processing': return { bg: '#DBEAFE', text: '#2563EB' }
      default: return { bg: '#F5F5F5', text: '#666' }
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'sent': return <CheckCircle size={14} />
      case 'failed': return <AlertCircle size={14} />
      case 'pending': return <Clock size={14} />
      case 'processing': return <Activity size={14} />
      default: return <Mail size={14} />
    }
  }

  return (
    <>
      <Helmet><title>Email Management | Admin | Kustom Koats</title></Helmet>
      <KKAdminLayout>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1.5rem', fontWeight: 700, color: '#000', margin: 0 }}>
              Email Management
            </h1>
            <p style={{ fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif", marginTop: 2 }}>
              Monitor email delivery, queue status, and system health
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={handleTestConnection}
              disabled={testingConnection}
              style={{ ...S.button, background: '#F5F5F5', color: '#000', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Zap size={14} />
              {testingConnection ? 'Testing...' : 'Test SMTP'}
            </button>
            <button
              onClick={handleProcessQueue}
              disabled={processingQueue}
              style={{ ...S.button, background: '#CA2A31', color: '#FFF', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} />
              {processingQueue ? 'Processing...' : 'Process Queue'}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid #E5E5E5' }}>
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'logs', label: 'Email Logs', icon: Mail },
            { id: 'queue', label: 'Queue Status', icon: Clock },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                ...S.tab,
                color: activeTab === tab.id ? '#CA2A31' : '#666',
                borderBottomColor: activeTab === tab.id ? '#CA2A31' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <tab.icon size={14} />
                {tab.label}
              </div>
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <div style={{ width: 32, height: 32, border: '3px solid #CA2A31', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <>
                {/* Stats Cards */}
                <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
                  <div style={S.statCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", fontWeight: 600, textTransform: 'uppercase' }}>
                        Total Sent
                      </span>
                      <CheckCircle size={18} style={{ color: '#16A34A' }} />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#000', fontFamily: "'Rajdhani', sans-serif" }}>
                      {stats?.sent || 0}
                    </div>
                  </div>

                  <div style={S.statCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", fontWeight: 600, textTransform: 'uppercase' }}>
                        Pending
                      </span>
                      <Clock size={18} style={{ color: '#D97706' }} />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#D97706', fontFamily: "'Rajdhani', sans-serif" }}>
                      {stats?.pending || 0}
                    </div>
                  </div>

                  <div style={S.statCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", fontWeight: 600, textTransform: 'uppercase' }}>
                        Failed
                      </span>
                      <AlertCircle size={18} style={{ color: '#DC2626' }} />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#DC2626', fontFamily: "'Rajdhani', sans-serif" }}>
                      {stats?.failed || 0}
                    </div>
                  </div>

                  <div style={S.statCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", fontWeight: 600, textTransform: 'uppercase' }}>
                        Processing
                      </span>
                      <Activity size={18} style={{ color: '#2563EB' }} />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#2563EB', fontFamily: "'Rajdhani', sans-serif" }}>
                      {stats?.processing || 0}
                    </div>
                  </div>
                </div>

                {/* Processor Status */}
                {processorStatus && (
                  <div style={{ ...S.card, marginBottom: 24 }}>
                    <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1rem', fontWeight: 700, color: '#000', marginBottom: 16 }}>
                      Queue Processor Status
                    </h3>
                    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", display: 'block', marginBottom: 4 }}>
                          Status
                        </span>
                        <span style={{
                          fontSize: '0.875rem',
                          fontFamily: "'Inter', sans-serif",
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: processorStatus.running ? '#DCFCE7' : '#FEE2E2',
                          color: processorStatus.running ? '#16A34A' : '#DC2626',
                        }}>
                          {processorStatus.running ? '● Running' : '○ Stopped'}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", display: 'block', marginBottom: 4 }}>
                          Interval
                        </span>
                        <span style={{ fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", fontWeight: 600, color: '#000' }}>
                          {processorStatus.interval ? `${processorStatus.interval / 1000}s` : '—'}
                        </span>
                      </div>
                      {processorStatus.lastRun && (
                        <div>
                          <span style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", display: 'block', marginBottom: 4 }}>
                            Last Run
                          </span>
                          <span style={{ fontSize: '0.875rem', fontFamily: "'Inter', sans-serif", fontWeight: 600, color: '#000' }}>
                            {new Date(processorStatus.lastRun).toLocaleTimeString('en-IN')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Test Email Form */}
                <div style={S.card}>
                  <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '1rem', fontWeight: 700, color: '#000', marginBottom: 16 }}>
                    Send Test Email
                  </h3>
                  <form onSubmit={handleSendTest} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div style={{ flex: 1, minWidth: 250 }}>
                      <label style={{ fontSize: '0.75rem', color: '#666', fontFamily: "'Inter', sans-serif", display: 'block', marginBottom: 6 }}>
                        Recipient Email
                      </label>
                      <input
                        type="email"
                        value={testEmail}
                        onChange={e => setTestEmail(e.target.value)}
                        placeholder="your@email.com"
                        required
                        style={{ ...S.input, width: '100%' }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sendingTest || !testEmail}
                      style={{
                        ...S.button,
                        background: '#CA2A31',
                        color: '#FFF',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        opacity: sendingTest || !testEmail ? 0.5 : 1,
                      }}
                    >
                      <Send size={14} />
                      {sendingTest ? 'Sending...' : 'Send Test'}
                    </button>
                  </form>
                </div>
              </>
            )}

            {/* Email Logs Tab */}
            {activeTab === 'logs' && (
              <>
                {/* Filters */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                    <input
                      style={{ ...S.input, paddingLeft: 32, width: '100%' }}
                      placeholder="Search by email or subject..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <select
                    style={{ ...S.input, background: '#FFF', cursor: 'pointer' }}
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Status</option>
                    <option value="sent">Sent</option>
                    <option value="failed">Failed</option>
                  </select>
                  <select
                    style={{ ...S.input, background: '#FFF', cursor: 'pointer' }}
                    value={typeFilter}
                    onChange={e => setTypeFilter(e.target.value)}
                  >
                    <option value="">All Types</option>
                    <option value="contact_notification">Contact Form</option>
                    <option value="enquiry_notification">Product Enquiry</option>
                    <option value="order_confirmation">Order Confirmation</option>
                    <option value="order_status">Order Status</option>
                    <option value="wholesale_notification">Wholesale</option>
                  </select>
                </div>

                {/* Logs Table */}
                <div style={{ background: '#FFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
                    <thead>
                      <tr style={{ background: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
                        {['Status', 'Type', 'Recipient', 'Subject', 'Sent At', 'Action'].map(h => (
                          <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#AAA', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>
                            {search || statusFilter || typeFilter ? 'No logs match your filters.' : 'No email logs found.'}
                          </td>
                        </tr>
                      ) : filteredLogs.map(log => {
                        const statusStyle = getStatusColor(log.status)
                        return (
                          <tr
                            key={log.id}
                            style={{ borderBottom: '1px solid #F8F8F8' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '4px 10px',
                                borderRadius: 999,
                                fontFamily: "'Inter', sans-serif",
                                background: statusStyle.bg,
                                color: statusStyle.text,
                              }}>
                                {getStatusIcon(log.status)}
                                {log.status}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555', fontFamily: "'Inter', sans-serif" }}>
                              {log.email_type?.replace(/_/g, ' ') || '—'}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#000', fontFamily: "'Inter', sans-serif", fontWeight: 500 }}>
                              {log.recipient || '—'}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555', fontFamily: "'Inter', sans-serif" }}>
                              {log.subject || '—'}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif" }}>
                              {log.sent_at ? new Date(log.sent_at).toLocaleString('en-IN') : '—'}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              {log.status === 'failed' && (
                                <button
                                  onClick={() => handleRetry(log.queue_id)}
                                  disabled={retrying === log.queue_id}
                                  style={{
                                    ...S.button,
                                    background: 'none',
                                    border: '1px solid #CA2A31',
                                    color: '#CA2A31',
                                    padding: '5px 10px',
                                    fontSize: '0.6875rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    opacity: retrying === log.queue_id ? 0.5 : 1,
                                  }}
                                >
                                  <RefreshCw size={12} />
                                  {retrying === log.queue_id ? 'Retrying...' : 'Retry'}
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Queue Tab */}
            {activeTab === 'queue' && (
              <div style={{ background: '#FFF', border: '1px solid #E5E5E5', borderRadius: 12, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
                  <thead>
                    <tr style={{ background: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
                      {['Status', 'Type', 'Recipient', 'Priority', 'Retry Count', 'Scheduled For', 'Action'].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.6875rem', fontWeight: 700, color: '#999', fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queue.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#AAA', fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' }}>
                          Queue is empty. All emails have been processed.
                        </td>
                      </tr>
                    ) : queue.map(item => {
                      const statusStyle = getStatusColor(item.status)
                      return (
                        <tr
                          key={item.id}
                          style={{ borderBottom: '1px solid #F8F8F8' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: 999,
                              fontFamily: "'Inter', sans-serif",
                              background: statusStyle.bg,
                              color: statusStyle.text,
                            }}>
                              {getStatusIcon(item.status)}
                              {item.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555', fontFamily: "'Inter', sans-serif" }}>
                            {item.email_type?.replace(/_/g, ' ') || '—'}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#000', fontFamily: "'Inter', sans-serif", fontWeight: 500 }}>
                            {item.recipient || '—'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{
                              fontSize: '0.75rem',
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 600,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: item.priority <= 3 ? '#FEF2F2' : '#F5F5F5',
                              color: item.priority <= 3 ? '#CA2A31' : '#666',
                            }}>
                              {item.priority}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#555', fontFamily: "'Inter', sans-serif" }}>
                            {item.retry_count} / {item.max_retries}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '0.8125rem', color: '#888', fontFamily: "'Inter', sans-serif" }}>
                            {item.scheduled_for ? new Date(item.scheduled_for).toLocaleString('en-IN') : 'Now'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {item.status === 'failed' && (
                              <button
                                onClick={() => handleRetry(item.id)}
                                disabled={retrying === item.id}
                                style={{
                                  ...S.button,
                                  background: 'none',
                                  border: '1px solid #CA2A31',
                                  color: '#CA2A31',
                                  padding: '5px 10px',
                                  fontSize: '0.6875rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  opacity: retrying === item.id ? 0.5 : 1,
                                }}
                              >
                                <RefreshCw size={12} />
                                {retrying === item.id ? 'Retrying...' : 'Retry'}
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </KKAdminLayout>
    </>
  )
}
