ALTER TABLE public.post_likes ADD COLUMN reaction text NOT NULL DEFAULT 'like' CHECK (reaction IN ('like','thanks','applause','celebrate','surprised','angry','sad'));
GRANT UPDATE (reaction) ON public.post_likes TO authenticated;
CREATE POLICY "change own reaction" ON public.post_likes FOR UPDATE TO authenticated USING (auth.uid() = user_id AND public.is_approved(auth.uid())) WITH CHECK (auth.uid() = user_id AND public.is_approved(auth.uid()));
CREATE OR REPLACE FUNCTION public.post_reaction_summary(_post_ids uuid[])
RETURNS TABLE (post_id uuid, reaction text, total bigint, mine boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$ SELECT l.post_id, l.reaction, count(*), bool_or(l.user_id = auth.uid()) FROM public.post_likes l WHERE l.post_id = ANY(_post_ids) GROUP BY l.post_id, l.reaction $$;
REVOKE ALL ON FUNCTION public.post_reaction_summary(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.post_reaction_summary(uuid[]) TO authenticated, service_role;