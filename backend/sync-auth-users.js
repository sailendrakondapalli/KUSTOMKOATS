import { supabase } from './config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function syncAuthUsers() {
  console.log('\n🔄 Syncing auth.users to users table...\n');
  console.log('='.repeat(60));

  try {
    // 1. Get all users from auth.users
    console.log('\n📥 Fetching all users from auth.users...');
    const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Error fetching auth users:', authError.message);
      return;
    }

    console.log(`✅ Found ${authUsers.length} users in auth.users`);

    // 2. Get existing users from users table
    console.log('\n📥 Fetching existing users from users table...');
    const { data: existingUsers, error: usersError } = await supabase
      .from('users')
      .select('id, email, role');

    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message);
      return;
    }

    const existingUserIds = new Set(existingUsers.map(u => u.id));
    console.log(`✅ Found ${existingUsers.length} users in users table`);

    // 3. Check profiles table for admin roles
    console.log('\n📥 Checking profiles table for admin roles...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role, full_name');

    const profileRoles = {};
    if (!profilesError && profiles) {
      profiles.forEach(p => {
        profileRoles[p.id] = {
          role: p.role,
          email: p.email,
          name: p.full_name
        };
      });
      console.log(`✅ Found ${profiles.length} profiles with role data`);
    }

    // 4. Prepare users to insert/update
    console.log('\n🔨 Processing users...');
    const usersToUpsert = [];
    
    for (const authUser of authUsers) {
      const profileData = profileRoles[authUser.id];
      const isAdmin = profileData?.role === 'admin';
      
      usersToUpsert.push({
        id: authUser.id,
        email: authUser.email,
        role: isAdmin ? 'admin' : 'customer',
        name: authUser.user_metadata?.full_name || profileData?.name || null,
        mobile_number: authUser.phone || null,
        is_active: true,
        created_at: authUser.created_at,
        updated_at: new Date().toISOString()
      });
    }

    console.log(`✅ Prepared ${usersToUpsert.length} users for upsert`);

    // 5. Upsert users in batches
    console.log('\n💾 Upserting users to users table...');
    const batchSize = 50;
    let inserted = 0;
    let updated = 0;

    for (let i = 0; i < usersToUpsert.length; i += batchSize) {
      const batch = usersToUpsert.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from('users')
        .upsert(batch, {
          onConflict: 'id',
          ignoreDuplicates: false
        })
        .select();

      if (error) {
        console.error(`❌ Error upserting batch ${i / batchSize + 1}:`, error.message);
        continue;
      }

      batch.forEach(user => {
        if (existingUserIds.has(user.id)) {
          updated++;
        } else {
          inserted++;
        }
      });

      console.log(`   Processed ${Math.min(i + batchSize, usersToUpsert.length)}/${usersToUpsert.length} users`);
    }

    // 6. Verify thallapallykirankumar75@gmail.com
    console.log('\n🎯 Verifying thallapallykirankumar75@gmail.com...');
    const { data: targetUser, error: targetError } = await supabase
      .from('users')
      .select('id, email, role, name')
      .eq('email', 'thallapallykirankumar75@gmail.com')
      .single();

    if (targetError) {
      console.error('❌ Error:', targetError.message);
    } else {
      console.log('✅ User verified:');
      console.log(`   Email: ${targetUser.email}`);
      console.log(`   Role: ${targetUser.role}`);
      console.log(`   Name: ${targetUser.name || 'N/A'}`);
    }

    // 7. Summary
    console.log('\n' + '='.repeat(60));
    console.log('✅ Sync complete!');
    console.log(`   New users inserted: ${inserted}`);
    console.log(`   Existing users updated: ${updated}`);
    
    // Final admin count
    const { data: adminUsers } = await supabase
      .from('users')
      .select('id, email, role')
      .eq('role', 'admin');

    console.log(`   Total admin users: ${adminUsers?.length || 0}`);
    console.log('='.repeat(60));
    console.log('');

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    console.error(err);
  }
}

syncAuthUsers();
