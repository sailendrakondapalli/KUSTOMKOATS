import { supabase } from '../lib/supabase'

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

export const emailService = {
  // Get email queue statistics
  async getStats() {
    return apiFetch('/emails/stats')
  },

  // Get email logs with optional filtering
  async getLogs(params = {}) {
    const query = new URLSearchParams()
    if (params.status) query.append('status', params.status)
    if (params.type) query.append('type', params.type)
    if (params.limit) query.append('limit', params.limit)
    if (params.offset) query.append('offset', params.offset)
    
    const queryString = query.toString()
    return apiFetch(`/emails/logs${queryString ? `?${queryString}` : ''}`)
  },

  // Get email queue entries
  async getQueue(params = {}) {
    const query = new URLSearchParams()
    if (params.status) query.append('status', params.status)
    if (params.limit) query.append('limit', params.limit)
    
    const queryString = query.toString()
    return apiFetch(`/emails/queue${queryString ? `?${queryString}` : ''}`)
  },

  // Retry a failed email
  async retryEmail(emailId) {
    return apiFetch(`/emails/retry/${emailId}`, {
      method: 'POST',
    })
  },

  // Test SMTP connection
  async testConnection() {
    return apiFetch('/emails/test-connection')
  },

  // Send a test email
  async sendTestEmail(toEmail) {
    return apiFetch('/emails/send-test', {
      method: 'POST',
      body: JSON.stringify({ to: toEmail }),
    })
  },

  // Manually trigger queue processing
  async processQueue() {
    return apiFetch('/emails/process-queue', {
      method: 'POST',
    })
  },

  // Get processor status
  async getProcessorStatus() {
    return apiFetch('/emails/processor-status')
  },
}
