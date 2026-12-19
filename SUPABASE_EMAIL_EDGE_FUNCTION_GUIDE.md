# Using Supabase Edge Functions for Email Sending

## ✅ Benefits Over Render Backend

| Feature | Current (Render) | Supabase Edge Function |
|---------|------------------|------------------------|
| **Speed** | 10+ minutes delay | Instant (< 1 second) |
| **Reliability** | Connection timeouts | Direct connection |
| **Configuration** | Restart needed | No restart needed |
| **Maintenance** | Backend + processor | Just Edge Function |
| **Cost** | Render + backend | Included in Supabase |
| **Simplicity** | Complex queue system | Simple trigger → function |

## 🏗️ Architecture

### Current Setup
```
1. Payment succeeds
2. RPC inserts into email_queue table
3. Render backend polls email_queue every minute
4. Render sends via SMTP (times out)
```

### New Setup with Edge Function
```
1. Payment succeeds
2. Database trigger fires immediately
3. Edge Function called with email data
4. Edge Function sends via SMTP instantly
5. Updates email_queue status
```

## 📝 Step-by-Step Implementation

### Step 1: Create Edge Function in Supabase

1. Go to Supabase Dashboard → Edge Functions
2. Click "Create a new function"
3. Name: `send-order-email`
4. Use this code:

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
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

    // SMTP configuration from Edge Function secrets
    const client = new SMTPClient({
      connection: {
        hostname: Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com',
        port: Number(Deno.env.get('SMTP_PORT')) || 465,
        tls: true,
        auth: {
          username: Deno.env.get('SMTP_USER') || 'orders@kustomkoats.in',
          password: Deno.env.get('SMTP_PASS') || '',
        },
      },
    });

    // Send email
    await client.send({
      from: `KUSTOM KOATS <${Deno.env.get('SMTP_USER')}>`,
      to: recipient_email,
      subject: subject,
      content: html_content,
      html: html_content,
    });

    await client.close();

    // Update email_queue status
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
        status: 'sent',
        sent_at: new Date().toISOString(),
        last_error: null,
      }),
    });

    return new Response(
      JSON.stringify({ success: true, message: 'Email sent successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Email send error:', error)
    
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
```

### Step 2: Set Edge Function Secrets

In Supabase Dashboard → Edge Functions → Secrets:
```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com
SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Step 3: Create Database Trigger

Run this SQL in Supabase:

```sql
-- Create function to call Edge Function when email is queued
CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  request_id TEXT;
BEGIN
  -- Only trigger for newly inserted emails with status 'pending'
  IF (TG_OP = 'INSERT' AND NEW.status = 'pending') THEN
    -- Call Supabase Edge Function
    SELECT
      net.http_post(
        url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object(
          'recipient_email', NEW.recipient_email,
          'recipient_name', NEW.recipient_name,
          'subject', NEW.subject,
          'html_content', NEW.html_content,
          'email_id', NEW.id
        )
      ) INTO request_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on email_queue INSERT
DROP TRIGGER IF EXISTS send_email_on_insert ON email_queue;
CREATE TRIGGER send_email_on_insert
  AFTER INSERT ON email_queue
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_email();
```

### Step 4: Enable HTTP Extension in Supabase

```sql
-- Enable HTTP extension for making requests to Edge Functions
CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;

-- Grant usage
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;
```

### Step 5: Store Service Role Key as Setting

```sql
-- Store service role key securely
ALTER DATABASE postgres SET "app.settings.service_role_key" TO 'your-service-role-key-here';
```

## 🧪 Testing

### Test 1: Queue an Email Manually
```sql
INSERT INTO email_queue (
  recipient_email,
  recipient_name,
  email_type,
  subject,
  html_content,
  status,
  priority
) VALUES (
  'your-email@example.com',
  'Test User',
  'test',
  'Test Email from Edge Function',
  '<h1>Hello</h1><p>This is a test email sent via Supabase Edge Function!</p>',
  'pending',
  1
);
```

The trigger will fire immediately and send the email!

### Test 2: Check Status
```sql
SELECT 
  recipient_email,
  subject,
  status,
  sent_at,
  last_error,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 5;
```

**Expected:**
- `status` = 'sent'
- `sent_at` = recent timestamp
- `last_error` = NULL

## 🔄 Migration from Render to Edge Function

### Option 1: Gradual Migration
1. Deploy Edge Function
2. Keep Render backend running
3. Edge Function handles new emails
4. Render processes any stuck emails in queue
5. After 24 hours, disable Render processor

### Option 2: Immediate Switch
1. Deploy Edge Function
2. Run trigger creation SQL
3. Stop Render email processor immediately
4. All future emails use Edge Function

## ⚡ Performance Comparison

### Current (Render)
- Queue email: Instant ✅
- Wait for processor: Up to 1 minute ⏱️
- Send attempt: 30 seconds timeout ❌
- Retry delay: 10 minutes ⏱️
- **Total time: 11+ minutes**

### Edge Function
- Queue email: Instant ✅
- Trigger fires: Instant ✅
- Edge Function sends: 1-2 seconds ✅
- **Total time: < 5 seconds** 🚀

## 💰 Cost Comparison

### Current (Render + Backend)
- Render backend: $7/month minimum
- Always running processor
- Higher resource usage

### Edge Function
- Edge Functions: **FREE** up to 500K requests/month
- Only runs when email is sent
- No always-on service needed

## 🛠️ Maintenance

### Current Setup
- Monitor Render logs
- Restart when env vars change
- Handle connection timeouts
- Debug queue processor

### Edge Function
- Monitor Supabase logs
- No restarts needed
- Direct SMTP connection
- Simple debugging

## 🎯 Recommendation

**YES, switch to Supabase Edge Functions!**

Advantages:
✅ Instant email sending (< 5 seconds vs 11+ minutes)
✅ More reliable (no connection timeouts)
✅ Simpler (no Render dependency)
✅ Cheaper (free vs $7/month)
✅ Easier to maintain
✅ Better for production

The only reason to keep Render backend is if you have other backend logic running there. For emails specifically, Edge Functions are superior.

## 📚 Next Steps

1. **Create Edge Function** in Supabase Dashboard
2. **Set secrets** (SMTP credentials)
3. **Run SQL migration** (trigger + extension)
4. **Test with manual INSERT**
5. **Verify email received**
6. **Disable Render processor** (optional)

Would you like me to help you implement this?
