CREATE OR REPLACE FUNCTION public.admin_online_users()
RETURNS TABLE(
  user_id uuid,
  full_name text,
  avatar_url text,
  club_name text,
  city text,
  last_seen_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Apenas administradores podem monitorar usuários on-line'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, p.avatar_url, p.club_name, p.city, activity.seen
  FROM public.profiles AS p
  CROSS JOIN LATERAL (
    SELECT max(a.last_seen_at) AS seen
    FROM public.user_activity_daily AS a
    WHERE a.user_id = p.id
  ) AS activity
  WHERE p.status = 'approved'
    AND p.is_active = true
    AND activity.seen >= now() - interval '2 minutes'
  ORDER BY activity.seen DESC, p.full_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_online_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_online_users() TO authenticated, service_role;