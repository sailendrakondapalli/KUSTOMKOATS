import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { 
      recipient_email, 
      recipient_name,
      subject,
      html_content,
      email_id 
    } = await req.json()

    console.log(`📧 Sending email to: ${recipient_email}`)
    console.log(`📌 Subject: ${subject}`)

    // SMTP configuration from environment
    const smtpHost = Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com'
    const smtpPort = Number(Deno.env.get('SMTP_PORT')) || 465
    const smtpUser = Deno.env.get('SMTP_USER') || 'orders@kustomkoats.in'
    const smtpPass = Deno.env.get('SMTP_PASS') || ''

    const client = new SMTPClient({
      connection: {
        hostname: smtpHost,
        port: smtpPort,
        tls: true,
        auth: {
          username: smtpUser,
          password: smtpPass,
        },
      },
    })

    // Send email
    await client.send({
      from: `KUSTOM KOATS <${smtpUser}>`,
      to: recipient_email,
      subject: subject,
      content: html_content,
      html: html_content,
    })

    await client.close()

    console.log(`✅ Email sent successfully to: ${recipient_email}`)

    // Update email_queue status to 'sent'
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/email_queue?id=eq.${email_id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        status: 'sent',
        sent_at: new Date().toISOString(),
        last_error: null,
      }),
    })

    if (!updateResponse.ok) {
      console.error('Failed to update email_queue status')
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Email sent successfully',
        email_id: email_id,
        recipient: recipient_email
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('❌ Email send error:', error)
    
    // Try to update email_queue with error
    try {
      const { email_id } = await req.json()
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

      await fetch(`${supabaseUrl}/rest/v1/email_queue?id=eq.${email_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          status: 'failed',
          failed_at: new Date().toISOString(),
          last_error: error.message,
          retry_count: 0, // Will retry on next trigger if needed
        }),
      })
    } catch (updateError) {
      console.error('Failed to update error status:', updateError)
    }
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 500 
      }
    )
  }
})
