CREATE OR REPLACE FUNCTION public.admin_set_library_pin(p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_pin !~ '^[0-9]{4,16}$' THEN RAISE EXCEPTION 'Invalid pin'; END IF;
  INSERT INTO public.private_settings(key, value)
  VALUES ('library_pin', p_pin)
  ON CONFLICT (key) DO UPDATE SET value = excluded.value;
  UPDATE public.member_library_sessions SET unlocked = false WHERE unlocked;
  RETURN true;
END;
$function$;

REVOKE ALL ON public.private_settings FROM anon, authenticated;
GRANT ALL ON public.private_settings TO service_role;