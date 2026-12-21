CREATE OR REPLACE FUNCTION public.tg_protect_profile_deletion() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.is_active AND OLD.status <> 'rejected' THEN
    RAISE EXCEPTION 'Somente usuários desativados ou rejeitados podem ser excluídos.' USING ERRCODE = '42501';
  END IF;
  IF public.is_super_admin(OLD.id) THEN
    RAISE EXCEPTION 'Um Super Administrador não pode ser excluído.' USING ERRCODE = '42501';
  END IF;
  RETURN OLD;
END; $$;
REVOKE ALL ON FUNCTION public.tg_protect_profile_deletion() FROM PUBLIC, anon, authenticated;