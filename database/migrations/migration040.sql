-- Migration 040: Make aasim.hussain0110@gmail.com an admin user
-- Date: 2026-12-05

-- Update the user's role to admin in auth.users metadata
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}',
  '"admin"'
)
WHERE email = 'aasim.hussain0110@gmail.com';

-- Verify the update
SELECT 
  id,
  email,
  raw_user_meta_data->>'role' as role,
  created_at
FROM auth.users
WHERE email = 'aasim.hussain0110@gmail.com';
