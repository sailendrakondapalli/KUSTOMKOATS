-- Optional social-media how-to links for individual products.
-- Run this migration in the Supabase SQL editor.

alter table public.products
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists youtube_url text;
