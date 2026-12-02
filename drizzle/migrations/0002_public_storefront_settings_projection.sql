CREATE OR REPLACE VIEW public.storefront_settings WITH (security_invoker = false) AS
SELECT
  business_name,
  logo_path,
  hero_heading,
  hero_description,
  hero_image_path,
  whatsapp_number,
  instagram_url,
  tiktok_url,
  contact_phone,
  contact_email,
  address,
  business_hours,
  about_title,
  about_content,
  about_image_path,
  footer_text
FROM public.site_settings
WHERE id = 1;
GRANT SELECT ON public.storefront_settings TO anon, authenticated;