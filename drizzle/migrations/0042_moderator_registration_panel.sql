CREATE FUNCTION public.staff_registration_checks(_ids uuid[])
RETURNS TABLE(user_id uuid, matched boolean, found boolean, lion_ok boolean, birth_ok boolean, name_ok boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT p.id, r.id IS NOT NULL AND (r.lion_number IS NULL OR r.lion_number = '' OR p.lion_number = '' OR r.lion_number = regexp_replace(p.lion_number, '\D', '', 'g')) AND (r.birth_date IS NULL OR p.birth_date IS NULL OR r.birth_date = p.birth_date),
 r.id IS NOT NULL,
 COALESCE(r.lion_number IS NULL OR r.lion_number = '' OR p.lion_number = '' OR r.lion_number = regexp_replace(p.lion_number, '\D', '', 'g'), false),
 COALESCE(r.birth_date IS NULL OR p.birth_date IS NULL OR r.birth_date = p.birth_date, false),
 COALESCE(lower(btrim(r.full_name)) = lower(btrim(p.full_name)), false)
 FROM public.profiles p LEFT JOIN LATERAL (
 SELECT mr.* FROM public.member_registry mr
 WHERE (nullif(regexp_replace(p.cpf, '\D', '', 'g'), '') IS NOT NULL AND mr.cpf = regexp_replace(p.cpf, '\D', '', 'g'))
 OR (nullif(regexp_replace(p.lion_number, '\D', '', 'g'), '') IS NOT NULL AND mr.lion_number = regexp_replace(p.lion_number, '\D', '', 'g'))
 ORDER BY (mr.cpf = regexp_replace(p.cpf, '\D', '', 'g')) DESC NULLS LAST, mr.id DESC LIMIT 1
 ) r ON true
 WHERE p.id = ANY(_ids) AND public.account_is_active(auth.uid()) AND public.is_moderator(auth.uid()) AND NOT public.is_super_admin(p.id);
$$;
REVOKE ALL ON FUNCTION public.staff_registration_checks(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_registration_checks(uuid[]) TO authenticated, service_role;
CREATE FUNCTION public.staff_set_registration_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.account_is_active(auth.uid()) OR NOT public.is_moderator(auth.uid()) THEN
 RAISE EXCEPTION 'Sem permissão para autorizar cadastros'; END IF;
 IF _status NOT IN ('approved','rejected') OR _status IS NULL THEN RAISE EXCEPTION 'Situação inválida'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = _user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Cadastro não encontrado'; END IF;
 IF public.is_super_admin(_user_id) OR public.is_moderator(_user_id) OR _user_id = auth.uid() THEN
 RAISE EXCEPTION 'Não é permitido alterar cadastros da equipe por este painel'; END IF;
 UPDATE public.profiles SET status = _status::public.profile_status WHERE id = _user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.staff_set_registration_status(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_set_registration_status(uuid,text) TO authenticated, service_role;