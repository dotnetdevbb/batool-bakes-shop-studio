DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
DROP POLICY IF EXISTS site_settings_signed_in_read ON public.site_settings;
REVOKE SELECT ON public.site_settings FROM anon;
CREATE POLICY site_settings_admin_select ON public.site_settings
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS product_images_public_read ON storage.objects;
DROP POLICY IF EXISTS product_images_signed_in_read ON storage.objects;
DROP POLICY IF EXISTS product_images_admin_insert ON storage.objects;
DROP POLICY IF EXISTS product_images_admin_update ON storage.objects;
DROP POLICY IF EXISTS product_images_admin_delete ON storage.objects;
CREATE POLICY product_images_authenticated_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'avatars'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  );
CREATE POLICY product_images_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'avatars'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  );
CREATE POLICY product_images_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'avatars'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'avatars'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  );
CREATE POLICY product_images_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'avatars'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  );

DROP POLICY IF EXISTS review_images_public_read_approved ON storage.objects;
DROP POLICY IF EXISTS review_images_signed_in_read ON storage.objects;
DROP POLICY IF EXISTS review_images_guest_insert ON storage.objects;
CREATE POLICY review_images_owner_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'review-images'
    AND (
      (select public.has_role((select auth.uid()), 'admin'))
      OR (
        owner_id = (select auth.uid()::text)
        AND (storage.foldername(name))[1] = 'pending'
        AND (storage.foldername(name))[2] = (select auth.uid()::text)
      )
    )
  );
CREATE POLICY review_images_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'review-images'
    AND owner_id = (select auth.uid()::text)
    AND (storage.foldername(name))[1] = 'pending'
    AND (storage.foldername(name))[2] = (select auth.uid()::text)
  );