ALTER TABLE public.clubs ADD COLUMN is_suspended boolean NOT NULL DEFAULT false;
DROP POLICY IF EXISTS clubs_select_authenticated ON public.clubs;
CREATE POLICY clubs_select_authenticated ON public.clubs FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR (is_approved(auth.uid()) AND NOT is_suspended));
CREATE OR REPLACE FUNCTION public.signup_club_directory()
 RETURNS TABLE(id uuid, name text, city text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT c.id, c.name, c.city FROM public.clubs c WHERE NOT c.is_suspended ORDER BY c.name; $$;