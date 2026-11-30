CREATE TABLE public.memorial_tributes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  lions_title text,
  club_name text NOT NULL,
  city text NOT NULL DEFAULT '',
  birth_date date,
  death_date date NOT NULL,
  avatar_url text,
  photo_path text,
  tribute text NOT NULL,
  created_by uuid NOT NULL,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.memorial_tributes TO authenticated;
GRANT ALL ON public.memorial_tributes TO service_role;
ALTER TABLE public.memorial_tributes ENABLE ROW LEVEL SECURITY;

CREATE POLICY memorial_tributes_select_authorized
ON public.memorial_tributes FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (
    public.is_approved(auth.uid())
    AND public.account_is_active(auth.uid())
    AND public.can_menu(auth.uid(), 'memorial', 'view')
  )
);

CREATE POLICY memorial_tributes_insert_authorized
ON public.memorial_tributes FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR (
      public.is_approved(auth.uid())
      AND public.account_is_active(auth.uid())
      AND public.can_menu(auth.uid(), 'memorial', 'create')
    )
  )
);

CREATE POLICY memorial_tributes_update_authorized
ON public.memorial_tributes FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (
    public.is_approved(auth.uid())
    AND public.account_is_active(auth.uid())
    AND public.can_menu(auth.uid(), 'memorial', 'edit')
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR (
    public.is_approved(auth.uid())
    AND public.account_is_active(auth.uid())
    AND public.can_menu(auth.uid(), 'memorial', 'edit')
  )
);

CREATE POLICY memorial_tributes_delete_authorized
ON public.memorial_tributes FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (
    public.is_approved(auth.uid())
    AND public.account_is_active(auth.uid())
    AND public.can_menu(auth.uid(), 'memorial', 'delete')
  )
);

CREATE OR REPLACE FUNCTION public.tg_memorial_tribute_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.created_by := OLD.created_by;
  NEW.created_at := OLD.created_at;
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER memorial_tribute_update
BEFORE UPDATE ON public.memorial_tributes
FOR EACH ROW EXECUTE FUNCTION public.tg_memorial_tribute_update();

INSERT INTO public.access_level_permissions
  (level_key, menu_key, can_view, can_create, can_edit, can_delete, can_approve)
SELECT
  al.key,
  'memorial',
  al.base_level IN ('approved', 'moderator', 'admin'),
  al.base_level IN ('moderator', 'admin'),
  al.base_level IN ('moderator', 'admin'),
  al.base_level = 'admin',
  false
FROM public.access_levels al
ON CONFLICT (level_key, menu_key) DO NOTHING;

CREATE POLICY memorial_photos_select_authorized
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'memorial-photos'
  AND (
    public.has_role(auth.uid(), 'admin')
    OR (
      public.is_approved(auth.uid())
      AND public.account_is_active(auth.uid())
      AND public.can_menu(auth.uid(), 'memorial', 'view')
    )
  )
);

CREATE POLICY memorial_photos_insert_authorized
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'memorial-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.can_menu(auth.uid(), 'memorial', 'create')
  )
);

CREATE POLICY memorial_photos_update_authorized
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'memorial-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.can_menu(auth.uid(), 'memorial', 'edit')
  )
)
WITH CHECK (
  bucket_id = 'memorial-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.can_menu(auth.uid(), 'memorial', 'edit')
  )
);

CREATE POLICY memorial_photos_delete_authorized
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'memorial-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.can_menu(auth.uid(), 'memorial', 'delete')
    OR public.can_menu(auth.uid(), 'memorial', 'edit')
  )
);