import { supabase } from './config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkUserSession() {
  const email = 'modaknaturalbeautyparlour@gmail.com';
  
  console.log('\n🔍 Debugging User Session for:', email);
  console.log('='.repeat(60));

  try {
    // 1. Get user from auth.users
    const { data: { users }, error } = await supabase.auth.admin.listUsers();
    const authUser = users?.find(u => u.email === email);

    if (!authUser) {
      console.log('❌ User not found in auth.users');
      return;
    }

    console.log('\n📧 Auth User Info:');
    console.log(`   Email: ${authUser.email}`);
    console.log(`   ID: ${authUser.id}`);
    console.log(`   user_metadata:`, JSON.stringify(authUser.user_metadata, null, 2));
    console.log(`   app_metadata:`, JSON.stringify(authUser.app_metadata, null, 2));

    // 2. Check users table
    console.log('\n👤 Users Table:');
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (userError) {
      console.log(`   ❌ Error: ${userError.message}`);
    } else {
      console.log(`   ✅ Found in users table`);
      console.log(`   Role: ${userData.role}`);
      console.log(`   Name: ${userData.name}`);
      console.log(`   Email: ${userData.email}`);
      console.log(`   Active: ${userData.is_active}`);
      console.log(`   Updated: ${userData.updated_at}`);
    }

    // 3. Test what ProtectedAdminRoute would see
    console.log('\n🛡️ ProtectedAdminRoute Check:');
    
    // Check users table
    const { data: check1 } = await supabase
      .from('users')
      .select('role')
      .eq('id', authUser.id)
      .single();
    
    console.log(`   users.role: ${check1?.role || 'NOT FOUND'}`);
    
    // Check profiles table (fallback)
    const { data: check2 } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .single();
    
    console.log(`   profiles.role: ${check2?.role || 'NOT FOUND'}`);
    
    // Check metadata (second fallback)
    const metaRole = authUser.user_metadata?.role || authUser.app_metadata?.role;
    console.log(`   metadata.role: ${metaRole || 'NOT FOUND'}`);

    // 4. Final verdict
    console.log('\n✅ VERDICT:');
    if (check1?.role === 'admin' || check2?.role === 'admin' || metaRole === 'admin') {
      console.log('   🎉 USER IS ADMIN - Should have access');
    } else {
      console.log('   ❌ USER IS NOT ADMIN - No access');
    }

    // 5. Solution
    if (check1?.role === 'admin') {
      console.log('\n💡 SOLUTION:');
      console.log('   The user IS admin in the database.');
      console.log('   They need to:');
      console.log('   1. Log out completely');
      console.log('   2. Clear browser cache/cookies OR use incognito');
      console.log('   3. Log back in');
      console.log('   The admin role should then be recognized.');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  }

  console.log('\n' + '='.repeat(60));
  console.log('');
}

checkUserSession();
