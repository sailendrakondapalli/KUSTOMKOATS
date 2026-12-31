-- Seed the editable copy used by the site footer.
-- Existing values are preserved so rerunning this migration does not overwrite admin edits.
INSERT INTO public.site_settings (key, value) VALUES
  ('footer_brand_name', 'KUSTOM KOATS'),
  ('footer_tagline', 'Automotive Grade Pearls'),
  ('footer_description', 'Premium automotive grade pearls, vinyl wraps, and accessories for professional custom finishes. Specializing in Xtreme Kolorz pearls, Xtreme Wrap vinyl films, and professional automotive accessories.'),
  ('footer_website', 'kustomkoats.in'),
  ('footer_website_url', 'https://kustomkoats.in'),
  ('footer_product_categories_heading', 'Product Categories'),
  ('footer_quick_links_heading', 'Quick Links'),
  ('footer_community_heading', 'Join Kustom Kulture'),
  ('footer_community_tagline', 'Where customization has no limits.'),
  ('footer_community_description', 'Join the Kustom Kulture community and connect with people who love making their rides truly their own. Discover custom builds, share your projects, get inspiration, exchange tips and tricks, know more about your and be part of a community built around the passion for customization.'),
  ('footer_community_motto', 'Your ride. Your style. Your Kulture.'),
  ('footer_community_button_text', 'Join Kustom Kulture — It''s Free'),
  ('footer_community_url', 'https://www.facebook.com/share/g/1FG2dbZosN/'),
  ('footer_payment_label', 'WE ACCEPT'),
  ('footer_copyright_text', '© {year} Kustom Koats. All rights reserved.'),
  ('footer_privacy_label', 'Privacy Policy'),
  ('footer_privacy_url', '/privacy-policy'),
  ('footer_shipping_label', 'Shipping'),
  ('footer_shipping_url', '/shipping-policy'),
  ('footer_returns_label', 'Returns'),
  ('footer_returns_url', '/refund-policy')
ON CONFLICT (key) DO NOTHING;
