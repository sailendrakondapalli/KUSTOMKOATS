-- Kustom Kulture landing page CMS.
-- Public visitors read the published page through the backend API. Admin writes
-- are performed only by the authenticated backend using its service-role client.

create table if not exists public.kustom_kulture_page_content (
  id smallint primary key default 1 check (id = 1),
  hero_title text not null default 'KUSTOM KULTURE',
  hero_subtitle text not null default 'DRIVEN BY KULTURE.',
  hero_image text,
  sections jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.set_kustom_kulture_page_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_kustom_kulture_page_updated_at
  on public.kustom_kulture_page_content;
create trigger trg_kustom_kulture_page_updated_at
  before update on public.kustom_kulture_page_content
  for each row execute function public.set_kustom_kulture_page_updated_at();

alter table public.kustom_kulture_page_content enable row level security;
drop policy if exists "Public can read Kustom Kulture page content"
  on public.kustom_kulture_page_content;
create policy "Public can read Kustom Kulture page content"
  on public.kustom_kulture_page_content for select using (true);

-- No client-side write policy: the admin-only backend API performs writes.
revoke all on table public.kustom_kulture_page_content from public, anon, authenticated;
grant select on table public.kustom_kulture_page_content to anon, authenticated;
grant all on table public.kustom_kulture_page_content to service_role;

insert into public.kustom_kulture_page_content
  (id, hero_title, hero_subtitle, hero_image, sections)
values
  (1, 'KUSTOM KULTURE', 'DRIVEN BY KULTURE.', null, '[
    {"id":"featured-stories","number":"01","title":"FEATURED STORIES","description":"Interesting people, businesses and industry stories.","enabled":true},
    {"id":"kulture-conversations","number":"02","title":"KULTURE CONVERSATIONS","description":"Interviews, podcasts and video episodes.","enabled":true},
    {"id":"business-spotlight","number":"03","title":"BUSINESS SPOTLIGHT","description":"Discover automotive businesses and manufacturers.","enabled":true},
    {"id":"the-workshop","number":"04","title":"THE WORKSHOP","description":"Craftsmanship, engineering, painting and restoration.","enabled":true},
    {"id":"automotive-lifestyle","number":"05","title":"AUTOMOTIVE LIFESTYLE","description":"Events, collections, travel and enthusiast culture.","enabled":true},
    {"id":"industry-insights","number":"06","title":"INDUSTRY INSIGHTS","description":"Knowledge, trends and entrepreneurship.","enabled":true},
    {"id":"how-tos","number":"07","title":"HOW-TO''S","description":"Practical guides, step-by-step tutorials and expert tips from industry professionals.","enabled":true}
  ]'::jsonb)
on conflict (id) do nothing;
