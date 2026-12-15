/**
 * Manually process email queue once
 */

import dotenv from 'dotenv';
import { processEmailQueue } from './src/services/emailQueueProcessor.js';

dotenv.config();

async function processOnce() {
  console.log('🔄 Processing email queue...\n');
  
  try {
    await processEmailQueue();
    console.log('\n✅ Queue processing complete');
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit(0);
}

processOnce();
