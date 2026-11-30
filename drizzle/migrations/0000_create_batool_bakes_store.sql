CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.order_status AS ENUM ('pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled');
CREATE TYPE public.delivery_type AS ENUM ('pickup', 'delivery');

CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_path text,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_select_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  image_path text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_public_read ON public.categories FOR SELECT TO anon USING (is_active);
CREATE POLICY categories_signed_in_read ON public.categories FOR SELECT TO authenticated USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY categories_admin_insert ON public.categories FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY categories_admin_update ON public.categories FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY categories_admin_delete ON public.categories FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX categories_display_order_idx ON public.categories (display_order, name);
CREATE INDEX categories_image_path_idx ON public.categories (image_path) WHERE image_path IS NOT NULL;

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  category_name text NOT NULL DEFAULT '',
  price numeric(12,2) CHECK (price IS NULL OR price >= 0),
  compare_at_price numeric(12,2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  image_paths text[] NOT NULL DEFAULT ARRAY[]::text[],
  variants jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(variants) = 'array'),
  customization_options jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(customization_options) = 'array'),
  available_sizes text[] NOT NULL DEFAULT ARRAY[]::text[],
  flavours text[] NOT NULL DEFAULT ARRAY[]::text[],
  is_available boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_public_read ON public.products FOR SELECT TO anon USING (is_active);
CREATE POLICY products_signed_in_read ON public.products FOR SELECT TO authenticated USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_admin_insert ON public.products FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_admin_update ON public.products FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_admin_delete ON public.products FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX products_category_active_idx ON public.products (category_id, is_active);
CREATE INDEX products_created_at_idx ON public.products (created_at DESC);
CREATE INDEX products_image_paths_gin_idx ON public.products USING gin (image_paths);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 2 AND 100),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(trim(comment)) BETWEEN 10 AND 2000),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text,
  image_paths text[] NOT NULL DEFAULT ARRAY[]::text[],
  status public.review_status NOT NULL DEFAULT 'pending',
  content_fingerprint text GENERATED ALWAYS AS (md5(lower(trim(customer_name)) || '|' || lower(trim(comment)))) STORED UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT INSERT ON public.reviews TO anon;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY reviews_public_read_approved ON public.reviews FOR SELECT TO anon USING (status = 'approved');
CREATE POLICY reviews_signed_in_read ON public.reviews FOR SELECT TO authenticated USING (status = 'approved' OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY reviews_guest_insert_pending ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending');
CREATE POLICY reviews_admin_update ON public.reviews FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY reviews_admin_delete ON public.reviews FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX reviews_product_status_created_idx ON public.reviews (product_id, status, created_at DESC);
CREATE INDEX reviews_image_paths_gin_idx ON public.reviews USING gin (image_paths);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_phone text NOT NULL DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(items) = 'array'),
  subtotal numeric(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  total numeric(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  order_notes text NOT NULL DEFAULT '',
  delivery_type public.delivery_type NOT NULL DEFAULT 'pickup',
  delivery_address text NOT NULL DEFAULT '',
  status public.order_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_admin_all ON public.orders FOR ALL TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX orders_created_at_idx ON public.orders (created_at DESC);
CREATE INDEX orders_status_created_idx ON public.orders (status, created_at DESC);

CREATE TABLE public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL DEFAULT 'Batool Bakes Studio',
  logo_path text,
  hero_heading text NOT NULL DEFAULT 'Freshly Baked, Beautifully Made.',
  hero_description text NOT NULL DEFAULT 'Cakes, pastries, savouries, breads, and desserts for everyday moments and celebrations.',
  hero_image_path text,
  whatsapp_number text NOT NULL DEFAULT '',
  instagram_url text NOT NULL DEFAULT '',
  tiktok_url text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  about_title text NOT NULL DEFAULT 'A little about our studio',
  about_content text NOT NULL DEFAULT '',
  about_image_path text,
  footer_text text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_settings_public_read ON public.site_settings FOR SELECT TO anon USING (true);
CREATE POLICY site_settings_signed_in_read ON public.site_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY site_settings_admin_update ON public.site_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (name, slug, description, display_order, is_active) VALUES
  ('Cakes', 'cakes', 'Celebration cakes, bento cakes, chocolate cakes, and custom designs.', 1, true),
  ('Pastries', 'pastries', 'Cream, fruit, chocolate, and flaky pastries.', 2, true),
  ('Savouries & Snacks', 'savouries-snacks', 'Patties, rolls, samosas, sandwiches, and savoury bites.', 3, true),
  ('Desserts', 'desserts', 'Brownies, cupcakes, cookies, donuts, cheesecakes, and more.', 4, true),
  ('Breads & Bakery', 'breads-bakery', 'Fresh bread, buns, croissants, biscuits, and rusks.', 5, true)
ON CONFLICT (slug) DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    CASE
      WHEN lower(coalesce(NEW.email, '')) = 'nomanejaz407@gmail.com' THEN 'Batool'
      ELSE coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(NEW.email, ''), '@', 1))
    END
  )
  ON CONFLICT (user_id) DO NOTHING;

  IF lower(coalesce(NEW.email, '')) = 'nomanejaz407@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (user_id, display_name)
SELECT id,
  CASE
    WHEN lower(coalesce(email, '')) = 'nomanejaz407@gmail.com' THEN 'Batool'
    ELSE coalesce(nullif(trim(raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(email, ''), '@', 1))
  END
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE lower(coalesce(email, '')) = 'nomanejaz407@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

CREATE POLICY product_images_public_read ON storage.objects FOR SELECT TO anon USING (
  bucket_id = 'product-images' AND (
    EXISTS (SELECT 1 FROM public.products p WHERE p.is_active AND p.image_paths @> ARRAY[name]::text[])
    OR EXISTS (SELECT 1 FROM public.categories c WHERE c.is_active AND c.image_path = name)
    OR EXISTS (SELECT 1 FROM public.site_settings s WHERE s.id = 1 AND (s.logo_path = name OR s.hero_image_path = name OR s.about_image_path = name))
  )
);
CREATE POLICY product_images_signed_in_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'product-images' AND (
    EXISTS (SELECT 1 FROM public.products p WHERE p.is_active AND p.image_paths @> ARRAY[name]::text[])
    OR EXISTS (SELECT 1 FROM public.categories c WHERE c.is_active AND c.image_path = name)
    OR EXISTS (SELECT 1 FROM public.site_settings s WHERE s.id = 1 AND (s.logo_path = name OR s.hero_image_path = name OR s.about_image_path = name))
    OR name LIKE 'avatars/' || (select auth.uid())::text || '/%'
    OR (select public.has_role((select auth.uid()), 'admin'))
  )
);
CREATE POLICY product_images_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'product-images' AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR name LIKE 'avatars/' || (select auth.uid())::text || '/%'
  )
);
CREATE POLICY product_images_admin_update ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'product-images' AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR name LIKE 'avatars/' || (select auth.uid())::text || '/%'
  )
) WITH CHECK (
  bucket_id = 'product-images' AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR name LIKE 'avatars/' || (select auth.uid())::text || '/%'
  )
);
CREATE POLICY product_images_admin_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'product-images' AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR name LIKE 'avatars/' || (select auth.uid())::text || '/%'
  )
);

CREATE POLICY review_images_public_read_approved ON storage.objects FOR SELECT TO anon USING (
  bucket_id = 'review-images' AND EXISTS (
    SELECT 1 FROM public.reviews r WHERE r.status = 'approved' AND r.image_paths @> ARRAY[name]::text[]
  )
);
CREATE POLICY review_images_signed_in_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'review-images' AND (
    EXISTS (SELECT 1 FROM public.reviews r WHERE r.status = 'approved' AND r.image_paths @> ARRAY[name]::text[])
    OR (select public.has_role((select auth.uid()), 'admin'))
  )
);
CREATE POLICY review_images_guest_insert ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (
  bucket_id = 'review-images' AND name LIKE 'pending/%'
);
CREATE POLICY review_images_admin_update ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'review-images' AND (select public.has_role((select auth.uid()), 'admin'))
) WITH CHECK (
  bucket_id = 'review-images' AND (select public.has_role((select auth.uid()), 'admin'))
);
CREATE POLICY review_images_admin_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'review-images' AND (select public.has_role((select auth.uid()), 'admin'))
);