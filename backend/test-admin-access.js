import { supabase } from './config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function testAdminAccess() {
  console.log('\n🔍 Testing Admin Access Setup\n');
  console.log('='.repeat(50));

  try {
    // 1. Check if users table exists and has data
    console.log('\n📊 Checking users table...');
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, role, name')
      .limit(10);

    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message);
    } else {
      console.log(`✅ Found ${users.length} users in users table:`);
      users.forEach(u => {
        console.log(`   - ${u.email || 'N/A'} | Role: ${u.role} | Name: ${u.name || 'N/A'}`);
      });
    }

    // 2. Check admin users specifically
    console.log('\n👑 Checking admin users...');
    const { data: admins, error: adminsError } = await supabase
      .from('users')
      .select('id, email, role, name')
      .eq('role', 'admin');

    if (adminsError) {
      console.error('❌ Error fetching admins:', adminsError.message);
    } else {
      console.log(`✅ Found ${admins.length} admin users:`);
      admins.forEach(a => {
        console.log(`   - ${a.email || 'N/A'} | Name: ${a.name || 'N/A'}`);
      });
    }

    // 3. Check thallapallykirankumar75@gmail.com specifically
    console.log('\n🎯 Checking thallapallykirankumar75@gmail.com...');
    const { data: targetUser, error: targetError } = await supabase
      .from('users')
      .select('*')
      .eq('email', 'thallapallykirankumar75@gmail.com')
      .single();

    if (targetError) {
      console.error('❌ Error:', targetError.message);
    } else if (targetUser) {
      console.log('✅ User found:');
      console.log(JSON.stringify(targetUser, null, 2));
    } else {
      console.log('⚠️  User not found in users table');
    }

    // 4. Check auth.users
    console.log('\n🔐 Checking auth.users...');
    const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Error fetching auth users:', authError.message);
    } else {
      console.log(`✅ Found ${authUsers.length} users in auth.users`);
      const target = authUsers.find(u => u.email === 'thallapallykirankumar75@gmail.com');
      if (target) {
        console.log('✅ thallapallykirankumar75@gmail.com exists in auth.users');
        console.log(`   ID: ${target.id}`);
        console.log(`   Email: ${target.email}`);
        console.log(`   Created: ${target.created_at}`);
      } else {
        console.log('⚠️  thallapallykirankumar75@gmail.com NOT found in auth.users');
      }
    }

    // 5. Check if profiles table still exists
    console.log('\n📋 Checking profiles table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role')
      .limit(5);

    if (profilesError) {
      if (profilesError.code === '42P01') {
        console.log('✅ profiles table does not exist (correctly dropped)');
      } else {
        console.error('❌ Error:', profilesError.message);
      }
    } else {
      console.log(`⚠️  profiles table still exists with ${profiles.length} records`);
      profiles.forEach(p => {
        console.log(`   - ${p.email || 'N/A'} | Role: ${p.role}`);
      });
    }

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }

  console.log('\n' + '='.repeat(50));
  console.log('✅ Test complete!\n');
}

testAdminAccess();
