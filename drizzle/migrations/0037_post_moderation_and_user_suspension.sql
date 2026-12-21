ALTER TABLE public.posts
  ADD COLUMN hidden_at timestamptz,
  ADD COLUMN hidden_by uuid;

DROP POLICY IF EXISTS "approved view posts" ON public.posts;
CREATE POLICY "approved view posts" ON public.posts
FOR SELECT TO authenticated
USING (
  (select public.is_approved((select auth.uid())))
  AND (
    hidden_at IS NULL
    OR author_id = (select auth.uid())
    OR (select public.can_menu((select auth.uid()), 'post-moderation', 'approve'))
  )
);

CREATE OR REPLACE FUNCTION public.tg_posts_lock_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.id := OLD.id; NEW.author_id := OLD.author_id; NEW.created_at := OLD.created_at;
  IF NEW.hidden_at IS DISTINCT FROM OLD.hidden_at OR NEW.hidden_by IS DISTINCT FROM OLD.hidden_by THEN
    IF auth.uid() IS NULL
       OR NOT public.is_approved(auth.uid())
       OR NOT public.can_menu(auth.uid(), 'post-moderation', 'approve') THEN
      RAISE EXCEPTION 'Você não tem permissão para ocultar publicações.' USING ERRCODE = '42501';
    END IF;
    NEW.content := OLD.content;
    NEW.image_url := OLD.image_url;
    RETURN NEW;
  END IF;
  IF OLD.created_at <= now() - interval '3 minutes' THEN
    RAISE EXCEPTION 'O prazo de 3 minutos para editar esta publicação terminou';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.set_post_hidden(_post_id uuid, _hidden boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Entre na sua conta para moderar publicações.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_approved(auth.uid())
     OR NOT public.can_menu(auth.uid(), 'post-moderation', 'approve') THEN
    RAISE EXCEPTION 'Você não tem permissão para ocultar publicações.' USING ERRCODE = '42501';
  END IF;
  UPDATE public.posts
     SET hidden_at = CASE WHEN _hidden THEN COALESCE(hidden_at, now()) ELSE NULL END,
         hidden_by = CASE WHEN _hidden THEN COALESCE(hidden_by, auth.uid()) ELSE NULL END
   WHERE id = _post_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Publicação não encontrada.';
  END IF;
  RETURN _hidden;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_post_hidden(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_post_hidden(uuid, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_user_active(_user_id uuid, _active boolean, _reason text DEFAULT NULL::text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _is_admin boolean := public.has_role(auth.uid(), 'admin');
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Entre na sua conta para suspender usuários.' USING ERRCODE = '42501';
  END IF;
  IF NOT _is_admin AND NOT (
       public.is_approved(auth.uid())
       AND public.can_menu(auth.uid(), 'user-suspension', 'approve')) THEN
    RAISE EXCEPTION 'Você não tem permissão para suspender ou reativar usuários.' USING ERRCODE = '42501';
  END IF;
  IF NOT _is_admin AND (
       public.has_role(_user_id, 'admin')
       OR public.is_super_admin(_user_id)
       OR public.current_access_level(_user_id) = 'admin') THEN
    RAISE EXCEPTION 'Apenas administradores podem suspender ou reativar um administrador.' USING ERRCODE = '42501';
  END IF;
  IF public.is_super_admin(_user_id) AND NOT _active THEN
    RAISE EXCEPTION 'Um Super Administrador não pode ser desativado';
  END IF;
  IF _user_id = auth.uid() AND NOT _active THEN
    RAISE EXCEPTION 'Você não pode desativar sua própria conta';
  END IF;
  UPDATE public.profiles SET is_active = _active WHERE id = _user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não encontrado.';
  END IF;
  INSERT INTO public.user_activation_audit (target_user_id, changed_by, active, reason)
  VALUES (_user_id, auth.uid(), _active, NULLIF(_reason, ''));
  RETURN _active;
END;
$$;