-- Migration 048: Page Banners System
-- Create table for managing banners on different pages

-- Create page_banners table
create table if not exists page_banners (
  id uuid primary key default gen_random_uuid(),
  page_identifier text not null, -- e.g., 'home', 'about', 'contact', 'products', 'category-xtreme-kolorz'
  title text,
  subtitle text,
  image_url text not null,
  link_url text,
  link_text text,
  display_order int default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create index on page_identifier for fast lookups
create index idx_page_banners_page on page_banners(page_identifier);
create index idx_page_banners_active on page_banners(is_active);

-- Enable RLS
alter table page_banners enable row level security;

-- Public can view active banners
create policy "Anyone can view active banners"
  on page_banners for select
  using (is_active = true);

-- Admins can manage banners
create policy "Admins can insert banners"
  on page_banners for insert
  with check (auth.jwt() ->> 'role' = 'admin');

create policy "Admins can update banners"
  on page_banners for update
  using (auth.jwt() ->> 'role' = 'admin');

create policy "Admins can delete banners"
  on page_banners for delete
  using (auth.jwt() ->> 'role' = 'admin');

-- Insert some example banners
insert into page_banners (page_identifier, title, subtitle, image_url, display_order, is_active) values
('home', 'Welcome to Kustom Koats', 'Premium Horse Riding Equipment', 'https://via.placeholder.com/1920x600', 1, true),
('products', 'Shop Our Collection', 'High-Quality Products for Your Horse', 'https://via.placeholder.com/1920x400', 1, true),
('about', 'About Kustom Koats', 'Your Trusted Partner in Horse Riding', 'https://via.placeholder.com/1920x400', 1, true);

-- Add comment
comment on table page_banners is 'Stores banner images and content for different pages';
