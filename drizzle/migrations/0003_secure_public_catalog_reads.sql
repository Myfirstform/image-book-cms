DROP POLICY IF EXISTS "Anyone can view courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can view courses" ON public.courses;
CREATE POLICY "Admins can view courses" ON public.courses FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
REVOKE SELECT ON TABLE public.courses FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.courses TO authenticated;

DROP POLICY IF EXISTS "Anyone can view faculties" ON public.faculties;
DROP POLICY IF EXISTS "Admins can view faculties" ON public.faculties;
CREATE POLICY "Admins can view faculties" ON public.faculties FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
REVOKE SELECT ON TABLE public.faculties FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.faculties TO authenticated;

DROP POLICY IF EXISTS "Anyone can view facilities" ON public.facilities;
DROP POLICY IF EXISTS "Admins can view facilities" ON public.facilities;
CREATE POLICY "Admins can view facilities" ON public.facilities FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
REVOKE SELECT ON TABLE public.facilities FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.facilities TO authenticated;

CREATE VIEW public.public_courses WITH (security_barrier = true) AS
SELECT c.id, c.title, c.description, c.duration, c.level, c.image_url,
       (row_number() OVER (ORDER BY c.created_at DESC, c.id))::integer AS sort_order
FROM public.courses AS c;
REVOKE ALL ON TABLE public.public_courses FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.public_courses TO anon, authenticated;

CREATE VIEW public.public_faculties WITH (security_barrier = true) AS
SELECT f.id, f.name, f.designation, f.image_url, f.display_order
FROM public.faculties AS f;
REVOKE ALL ON TABLE public.public_faculties FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.public_faculties TO anon, authenticated;

CREATE VIEW public.public_facilities WITH (security_barrier = true) AS
SELECT f.id, f.title, f.description, f.image_url,
       (row_number() OVER (ORDER BY f.created_at ASC NULLS LAST, f.id))::integer AS sort_order
FROM public.facilities AS f;
REVOKE ALL ON TABLE public.public_facilities FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.public_facilities TO anon, authenticated;