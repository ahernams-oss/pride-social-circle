ALTER TABLE public.post_comments
  ADD COLUMN hidden_at timestamptz,
  ADD COLUMN hidden_by uuid;

DROP POLICY IF EXISTS "approved view comments" ON public.post_comments;
CREATE POLICY "approved view comments" ON public.post_comments
FOR SELECT TO authenticated
USING (
  (select public.is_approved((select auth.uid())))
  AND (
    hidden_at IS NULL
    OR author_id = (select auth.uid())
    OR (select public.can_menu((select auth.uid()), 'comment-moderation', 'approve'))
  )
);

CREATE OR REPLACE FUNCTION public.set_comment_hidden(_comment_id uuid, _hidden boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Entre na sua conta para moderar comentários.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_approved(auth.uid())
     OR NOT public.can_menu(auth.uid(), 'comment-moderation', 'approve') THEN
    RAISE EXCEPTION 'Você não tem permissão para ocultar comentários.' USING ERRCODE = '42501';
  END IF;
  UPDATE public.post_comments
     SET hidden_at = CASE WHEN _hidden THEN COALESCE(hidden_at, now()) ELSE NULL END,
         hidden_by = CASE WHEN _hidden THEN COALESCE(hidden_by, auth.uid()) ELSE NULL END
   WHERE id = _comment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comentário não encontrado.';
  END IF;
  RETURN _hidden;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_comment_hidden(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_comment_hidden(uuid, boolean) TO authenticated, service_role;