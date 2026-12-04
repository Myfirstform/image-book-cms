DROP POLICY IF EXISTS "Anyone can view site settings" ON public.site_settings;
CREATE POLICY "Anyone can view secondary admission status"
ON public.site_settings
FOR SELECT
TO anon, authenticated
USING (key = 'secondary_admission');

DROP POLICY IF EXISTS "Anyone can view classes" ON public.classes;
CREATE POLICY "Admins can view classes"
ON public.classes
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));