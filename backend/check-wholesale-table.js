import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkTable() {
  console.log('🔍 Checking wholesale_applications table...\n');

  // Try to insert a test record
  try {
    const testData = {
      full_name: 'Test User',
      email: 'test@example.com',
      phone_number: '+1234567890',
      business_name: 'Test Business',
      application_type: 'wholesaler',
      city: 'Test City',
      state: 'Test State',
      pincode: '123456',
      message: 'Test message',
      status: 'pending'
    };

    console.log('Attempting to insert test record...\n');
    
    const { data, error } = await supabase
      .from('wholesale_applications')
      .insert([testData])
      .select()
      .single();

    if (error) {
      console.error('❌ Insert failed:', error);
      console.error('\nThis suggests there might be a database trigger or constraint.');
      console.error('Check your Supabase database for triggers on wholesale_applications table.');
      
      // Try to see if we can query existing records
      console.log('\n📋 Checking existing records...\n');
      const { data: existing, error: queryError } = await supabase
        .from('wholesale_applications')
        .select('*')
        .limit(1);
      
      if (!queryError && existing) {
        console.log('✅ Can query table. Sample structure:');
        console.log(JSON.stringify(existing[0] || 'No records', null, 2));
      }
      
      return;
    }

    console.log('✅ Insert successful!');
    console.log('Data:', JSON.stringify(data, null, 2));

    // Clean up test record
    await supabase
      .from('wholesale_applications')
      .delete()
      .eq('id', data.id);
    
    console.log('\n✅ Test record cleaned up');
    console.log('\n🎉 Table is working correctly!');

  } catch (err) {
    console.error('❌ Exception:', err);
  }
}

checkTable().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
