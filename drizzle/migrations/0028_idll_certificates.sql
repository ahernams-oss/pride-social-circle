CREATE TABLE public.idll_editions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  place_date text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.idll_signers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.idll_editions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL,
  role_label text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  signature_data text,
  signed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.idll_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.idll_editions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (edition_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idll_editions, public.idll_signers, public.idll_participants TO authenticated;
GRANT ALL ON public.idll_editions, public.idll_signers, public.idll_participants TO service_role;
ALTER TABLE public.idll_editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idll_signers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idll_participants ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.idll_is_member(_edition uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.idll_signers WHERE edition_id=_edition AND user_id=_user)
      OR EXISTS (SELECT 1 FROM public.idll_participants WHERE edition_id=_edition AND user_id=_user)
$$;

CREATE POLICY idll_editions_admin ON public.idll_editions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY idll_editions_read ON public.idll_editions FOR SELECT TO authenticated
  USING (public.idll_is_member(id, auth.uid()) AND public.account_is_active(auth.uid()));

CREATE POLICY idll_signers_admin ON public.idll_signers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY idll_signers_read ON public.idll_signers FOR SELECT TO authenticated
  USING (public.idll_is_member(edition_id, auth.uid()) AND public.account_is_active(auth.uid()));
CREATE POLICY idll_signers_sign_own ON public.idll_signers FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.account_is_active(auth.uid()))
  WITH CHECK (user_id = auth.uid());

CREATE POLICY idll_participants_admin ON public.idll_participants FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY idll_participants_read_own ON public.idll_participants FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.account_is_active(auth.uid()));

CREATE OR REPLACE FUNCTION public.tg_idll_signer_lock()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    NEW.id := OLD.id; NEW.edition_id := OLD.edition_id; NEW.user_id := OLD.user_id;
    NEW.display_name := OLD.display_name; NEW.role_label := OLD.role_label;
    NEW.order_index := OLD.order_index; NEW.created_at := OLD.created_at;
  END IF;
  IF NEW.signature_data IS DISTINCT FROM OLD.signature_data THEN
    IF NEW.signature_data IS NOT NULL AND length(NEW.signature_data) > 300000 THEN
      RAISE EXCEPTION 'Assinatura muito grande';
    END IF;
    NEW.signed_at := CASE WHEN NEW.signature_data IS NULL THEN NULL ELSE now() END;
  ELSE
    NEW.signed_at := OLD.signed_at;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER idll_signer_lock BEFORE UPDATE ON public.idll_signers
  FOR EACH ROW EXECUTE FUNCTION public.tg_idll_signer_lock();