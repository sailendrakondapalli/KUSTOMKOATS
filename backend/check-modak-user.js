import { supabase } from './config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkModakUser() {
  console.log('\n🔍 Checking modakbeautyparlour user...\n');
  console.log('='.repeat(60));

  try {
    // Check in users table
    console.log('\n📊 Checking users table...');
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .ilike('email', '%modak%');

    if (usersError) {
      console.error('❌ Error:', usersError.message);
    } else {
      console.log(`✅ Found ${users.length} matching users:`);
      users.forEach(u => {
        console.log('\n' + '-'.repeat(60));
        console.log(`Email: ${u.email}`);
        console.log(`Role: ${u.role}`);
        console.log(`Name: ${u.name || 'N/A'}`);
        console.log(`ID: ${u.id}`);
        console.log(`Active: ${u.is_active}`);
        console.log(`Updated: ${u.updated_at}`);
      });
    }

    // Check in auth.users
    console.log('\n🔐 Checking auth.users...');
    const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Error:', authError.message);
    } else {
      const modakUser = authUsers.find(u => u.email?.toLowerCase().includes('modak'));
      if (modakUser) {
        console.log('✅ Found in auth.users:');
        console.log(`   Email: ${modakUser.email}`);
        console.log(`   ID: ${modakUser.id}`);
        console.log(`   Created: ${modakUser.created_at}`);
      } else {
        console.log('❌ Not found in auth.users');
      }
    }

    // Check in profiles table
    console.log('\n📋 Checking profiles table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .ilike('email', '%modak%');

    if (profilesError) {
      if (profilesError.code === '42P01') {
        console.log('✅ profiles table does not exist');
      } else {
        console.error('❌ Error:', profilesError.message);
      }
    } else if (profiles && profiles.length > 0) {
      console.log(`⚠️ Found ${profiles.length} in profiles table:`);
      profiles.forEach(p => {
        console.log(`   Email: ${p.email}`);
        console.log(`   Role: ${p.role}`);
      });
    }

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }

  console.log('\n' + '='.repeat(60));
  console.log('');
}

checkModakUser();
