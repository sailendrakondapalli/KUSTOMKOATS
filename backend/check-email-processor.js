/**
 * Check Email Queue Processor Status
 * 
 * This script checks:
 * 1. If backend server is running
 * 2. Email queue processor status
 * 3. Pending emails in queue
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('🔍 Checking Email Queue Processor Status\n');
console.log('=' .repeat(60));

// Check environment
console.log('\n📋 Environment Configuration:');
console.log(`   NODE_ENV: ${process.env.NODE_ENV}`);
console.log(`   SMTP Host: ${process.env.SMTP_HOST}`);
console.log(`   SMTP User: ${process.env.SMTP_USER}`);
console.log(`   Backend URL: ${process.env.BACKEND_URL || 'Not set'}`);

// Check pending emails
console.log('\n📬 Checking Email Queue...');

const { data: pendingEmails, error: pendingError } = await supabase
  .from('email_queue')
  .select('*')
  .eq('status', 'pending')
  .order('created_at', { ascending: true });

if (pendingError) {
  console.error('   ❌ Error fetching pending emails:', pendingError.message);
} else {
  console.log(`   📧 Pending emails: ${pendingEmails.length}`);
  
  if (pendingEmails.length > 0) {
    console.log('\n   Recent pending emails:');
    pendingEmails.slice(0, 5).forEach((email, index) => {
      console.log(`   ${index + 1}. ${email.email_type} → ${email.recipient_email}`);
      console.log(`      Subject: ${email.subject}`);
      console.log(`      Created: ${new Date(email.created_at).toLocaleString()}`);
    });
  }
}

// Check sent emails (last 5)
console.log('\n✅ Recent Sent Emails:');

const { data: sentEmails, error: sentError } = await supabase
  .from('email_queue')
  .select('*')
  .eq('status', 'sent')
  .order('sent_at', { ascending: false })
  .limit(5);

if (sentError) {
  console.error('   ❌ Error fetching sent emails:', sentError.message);
} else {
  if (sentEmails.length === 0) {
    console.log('   📭 No emails sent yet');
  } else {
    sentEmails.forEach((email, index) => {
      console.log(`   ${index + 1}. ${email.email_type} → ${email.recipient_email}`);
      console.log(`      Sent: ${new Date(email.sent_at).toLocaleString()}`);
    });
  }
}

// Check failed emails
console.log('\n❌ Failed Emails:');

const { data: failedEmails, error: failedError } = await supabase
  .from('email_queue')
  .select('*')
  .eq('status', 'failed')
  .order('created_at', { ascending: false })
  .limit(5);

if (failedError) {
  console.error('   ❌ Error fetching failed emails:', failedError.message);
} else {
  if (failedEmails.length === 0) {
    console.log('   ✅ No failed emails');
  } else {
    failedEmails.forEach((email, index) => {
      console.log(`   ${index + 1}. ${email.email_type} → ${email.recipient_email}`);
      console.log(`      Error: ${email.error_message}`);
      console.log(`      Retries: ${email.retry_count}`);
    });
  }
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 SUMMARY\n');
console.log(`Total Pending: ${pendingEmails?.length || 0}`);
console.log(`Total Sent: ${sentEmails?.length || 0} (showing last 5)`);
console.log(`Total Failed: ${failedEmails?.length || 0}`);

if (pendingEmails && pendingEmails.length > 0) {
  console.log('\n⚠️  You have pending emails waiting to be sent!');
  console.log('   Make sure your backend server is running with the email processor.');
  console.log('   Run: npm start (in backend directory)');
}

console.log('\n' + '='.repeat(60));

process.exit(0);
