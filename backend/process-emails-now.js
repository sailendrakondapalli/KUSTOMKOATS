/**
 * Manually Process Email Queue NOW
 * This script immediately processes pending emails without waiting for the 60-second interval
 */

import { processEmailQueue } from './src/services/emailQueueProcessor.js';

console.log('🚀 Manually processing email queue...\n');
console.log('=' .repeat(60));

try {
  await processEmailQueue();
  console.log('\n' + '='.repeat(60));
  console.log('✅ Email processing complete!');
  console.log('\nCheck the logs above to see which emails were sent.');
  console.log('\nTo verify, run: node check-email-processor.js');
} catch (error) {
  console.error('\n❌ Error processing emails:', error);
}

process.exit(0);
