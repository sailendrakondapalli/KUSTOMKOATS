/**
 * Check email queue status
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';

dotenv.config();

async function checkQueue() {
  console.log('📧 Email Queue Status\n');

  try {
    // Get queue stats
    const { data: pending } = await supabase
      .from('email_queue')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');

    const { data: processing } = await supabase
      .from('email_queue')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'processing');

    const { data: sent } = await supabase
      .from('email_queue')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'sent');

    const { data: failed } = await supabase
      .from('email_queue')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'failed');

    console.log('📊 Queue Statistics:');
    console.log(`   Pending: ${pending || 0}`);
    console.log(`   Processing: ${processing || 0}`);
    console.log(`   Sent: ${sent || 0}`);
    console.log(`   Failed: ${failed || 0}\n`);

    // Get recent emails
    const { data: recent } = await supabase
      .from('email_queue')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recent && recent.length > 0) {
      console.log('📬 Recent Emails (last 5):');
      recent.forEach((email, i) => {
        console.log(`\n   ${i + 1}. ${email.email_type} → ${email.recipient_email}`);
        console.log(`      Status: ${email.status}`);
        console.log(`      Created: ${email.created_at}`);
        if (email.sent_at) console.log(`      Sent: ${email.sent_at}`);
        if (email.error_message) console.log(`      Error: ${email.error_message}`);
        if (email.related_order_id) console.log(`      Order: ${email.related_order_id}`);
      });
    } else {
      console.log('📭 No emails in queue\n');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  process.exit(0);
}

checkQueue();
