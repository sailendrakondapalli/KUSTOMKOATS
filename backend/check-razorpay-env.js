/**
 * Check if Razorpay environment variables are loaded
 */
import dotenv from 'dotenv';

dotenv.config();

console.log('=== RAZORPAY ENVIRONMENT CHECK ===');
console.log('RAZORPAY_KEY_ID:', process.env.RAZORPAY_KEY_ID ? '✅ Set' : '❌ Missing');
console.log('RAZORPAY_KEY_SECRET:', process.env.RAZORPAY_KEY_SECRET ? '✅ Set' : '❌ Missing');
console.log('');
console.log('RAZORPAY_KEY_ID value:', process.env.RAZORPAY_KEY_ID);
console.log('RAZORPAY_KEY_SECRET value:', process.env.RAZORPAY_KEY_SECRET ? `${process.env.RAZORPAY_KEY_SECRET.substring(0, 10)}...` : 'undefined');
