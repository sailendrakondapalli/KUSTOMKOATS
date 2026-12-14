-- Grant admin access to thallapallykirankumar75@gmail.com
-- This script updates the user role to 'admin' for the specified email address

-- Update the user role to admin
UPDATE users 
SET 
  role = 'admin',
  updated_at = NOW()
WHERE email = 'thallapallykirankumar75@gmail.com';

-- Verify the update
SELECT 
  id,
  name,
  email,
  role,
  is_active,
  updated_at
FROM users
WHERE email = 'thallapallykirankumar75@gmail.com';

-- If the user doesn't exist in the users table but exists in auth.users,
-- you may need to create the user record first:
-- INSERT INTO users (id, email, role, name, is_active)
-- SELECT 
--   id,
--   email,
--   'admin',
--   COALESCE(raw_user_meta_data->>'name', email),
--   true
-- FROM auth.users
-- WHERE email = 'thallapallykirankumar75@gmail.com'
-- ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = NOW();
