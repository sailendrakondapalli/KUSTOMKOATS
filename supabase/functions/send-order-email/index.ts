import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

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

    // Use Resend API for reliable email delivery
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('SMTP_USER') || 'orders@kustomkoats.in'

    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY is not configured')
    }

    // Send email via Resend API
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `KUSTOM KOATS <${fromEmail}>`,
        to: [recipient_email],
        subject: subject,
        html: html_content,
      })
    })

    const resendData = await resendResponse.json()

    if (!resendResponse.ok) {
      throw new Error(`Resend API error: ${JSON.stringify(resendData)}`)
    }

    console.log(`✅ Email sent successfully to: ${recipient_email}`)
    console.log(`📬 Resend ID: ${resendData.id}`)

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
        metadata: { resend_id: resendData.id }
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
        recipient: recipient_email,
        resend_id: resendData.id
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('❌ Email send error:', error)
    
    // Try to update email_queue with error
    try {
      const body = await req.json()
      const email_id = body.email_id
      
      if (email_id) {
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
            last_error: error.message,
          }),
        })
      }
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
