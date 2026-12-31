-- Destructively remove the retired Blog feature and its stored content.
-- Run this migration only after confirming that Blog articles and images are no longer needed.
begin;

do $$
begin
  -- Remove the obsolete Blog-only category mapping from Kustom Kulture CMS sections
  -- if migration050 has already been applied in this database.
  if to_regclass('public.kustom_kulture_page_content') is not null then
    execute $cleanup$
      update public.kustom_kulture_page_content
      set sections = (
        select coalesce(jsonb_agg(section - 'category_slug' order by ordinality), '[]'::jsonb)
        from jsonb_array_elements(
          case when jsonb_typeof(sections) = 'array' then sections else '[]'::jsonb end
        ) with ordinality as items(section, ordinality)
      )
      where jsonb_typeof(sections) = 'array'
    $cleanup$;
  end if;

  -- Uploaded article thumbnails used the images bucket under the blog/ prefix.
  if to_regclass('storage.objects') is not null then
    delete from storage.objects
    where bucket_id = 'images' and name like 'blog/%';
  end if;
end
$$;

drop table if exists public.kustom_kultor_blog cascade;
drop table if exists public.kustom_kultor_blogs cascade;
drop table if exists public.blog_posts cascade;
drop table if exists public.blog_categories cascade;

commit;
