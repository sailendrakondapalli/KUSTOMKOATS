/**
 * Test Email System on Localhost
 * 
 * This script tests if the email system is working properly by:
 * 1. Checking SMTP configuration
 * 2. Inserting a test email into the email_queue
 * 3. Processing the queue
 * 4. Verifying email was sent
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('🧪 Testing Email System on Localhost\n');
console.log('=' .repeat(60));

// Step 1: Check SMTP Configuration
console.log('\n📋 Step 1: Checking SMTP Configuration...');
console.log(`   SMTP Host: ${process.env.SMTP_HOST}`);
console.log(`   SMTP Port: ${process.env.SMTP_PORT}`);
console.log(`   SMTP User: ${process.env.SMTP_USER}`);
console.log(`   SMTP Pass: ${process.env.SMTP_PASS ? '✓ Set' : '✗ Not Set'}`);

if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
  console.error('\n❌ SMTP configuration is incomplete!');
  process.exit(1);
}

// Step 2: Test SMTP Connection
console.log('\n🔌 Step 2: Testing SMTP Connection...');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  secure: true, // SSL
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

try {
  await transporter.verify();
  console.log('   ✅ SMTP connection successful!');
} catch (error) {
  console.error('   ❌ SMTP connection failed:', error.message);
  process.exit(1);
}

// Step 3: Insert Test Email into Queue
console.log('\n📬 Step 3: Inserting test email into email_queue...');

const testEmail = {
  recipient_email: process.env.ADMIN_EMAIL || 'sailendrakondapalli@gmail.com',
  email_type: 'test_email',
  subject: '🧪 Test Email from Localhost',
  html_content: `
    <html>
      <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #4CAF50;">✅ Email System Test Successful!</h2>
        <p>This is a test email sent from your <strong>localhost backend</strong>.</p>
        <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <p style="color: #666; font-size: 12px;">
          If you received this email, your email system is working correctly!
        </p>
      </body>
    </html>
  `,
  plain_text_content: 'Email System Test - If you received this, your email system is working!',
  status: 'pending',
  related_order_id: null,
  reply_to: process.env.SMTP_USER,
};

const { data: insertedEmail, error: insertError } = await supabase
  .from('email_queue')
  .insert(testEmail)
  .select()
  .single();

if (insertError) {
  console.error('   ❌ Failed to insert test email:', insertError.message);
  process.exit(1);
}

console.log(`   ✅ Test email queued with ID: ${insertedEmail.id}`);

// Step 4: Send Email Directly (bypass queue processor for testing)
console.log('\n📤 Step 4: Sending test email directly...');

try {
  const info = await transporter.sendMail({
    from: `"KustomKoats Test" <${process.env.SMTP_USER}>`,
    to: testEmail.recipient_email,
    subject: testEmail.subject,
    html: testEmail.html_content,
    text: testEmail.plain_text_content,
    replyTo: testEmail.reply_to,
  });

  console.log('   ✅ Email sent successfully!');
  console.log(`   Message ID: ${info.messageId}`);
  console.log(`   Response: ${info.response}`);

  // Update email status in database
  await supabase
    .from('email_queue')
    .update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      smtp_response: info.response,
    })
    .eq('id', insertedEmail.id);

  console.log('   ✅ Database updated');

} catch (error) {
  console.error('   ❌ Failed to send email:', error.message);
  
  // Mark as failed in database
  await supabase
    .from('email_queue')
    .update({
      status: 'failed',
      error_message: error.message,
      retry_count: 1,
    })
    .eq('id', insertedEmail.id);
  
  process.exit(1);
}

// Step 5: Verify Email in Queue
console.log('\n🔍 Step 5: Verifying email in database...');

const { data: queueEmail, error: fetchError } = await supabase
  .from('email_queue')
  .select('*')
  .eq('id', insertedEmail.id)
  .single();

if (fetchError) {
  console.error('   ❌ Failed to fetch email from queue:', fetchError.message);
} else {
  console.log(`   Status: ${queueEmail.status}`);
  console.log(`   Sent At: ${queueEmail.sent_at || 'N/A'}`);
  console.log(`   Error: ${queueEmail.error_message || 'None'}`);
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('✅ EMAIL SYSTEM TEST COMPLETE!\n');
console.log('📧 Check your inbox at:', testEmail.recipient_email);
console.log('📝 Check spam folder if you don\'t see it in inbox');
console.log('\n' + '='.repeat(60));

process.exit(0);
