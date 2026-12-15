/**
 * Test script to verify admin email sending to all active admins
 */

import dotenv from 'dotenv';
import { sendNewOrderNotificationToAdmin } from './src/services/emailServiceEnhanced.js';

dotenv.config();

async function testAdminEmails() {
  console.log('🧪 Testing admin email distribution...\n');

  try {
    const result = await sendNewOrderNotificationToAdmin({
      orderId: '0ac5119f-c0cd-4e25-8aa8-dd6e2268c1ab',
      displayOrderId: 'TEST-001',
      customerName: 'Test Customer',
      customerEmail: 'test@example.com',
      items: [{ name: 'Test Product', quantity: 1, price: 100 }],
      total: 100,
      paymentMethod: 'razorpay',
      relatedOrderId: '0ac5119f-c0cd-4e25-8aa8-dd6e2268c1ab',
    });

    console.log('\n✅ Result:', JSON.stringify(result, null, 2));

    if (result.businessEmailQueued) {
      console.log('\n✅ Business email (orders@kustomkoats.in) queued');
    }

    if (result.adminEmailsQueued > 0) {
      console.log(`✅ ${result.adminEmailsQueued} admin emails queued`);
    }

    if (result.errors && result.errors.length > 0) {
      console.log('\n❌ Errors:');
      result.errors.forEach(err => {
        console.log(`   - ${err.recipient}: ${err.error}`);
      });
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

testAdminEmails();
