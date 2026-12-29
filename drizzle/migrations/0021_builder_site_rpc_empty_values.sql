CREATE OR REPLACE FUNCTION public.save_builder_site(_id uuid, _title text, _options jsonb, _html text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid := auth.uid(); result uuid;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sign in to publish'; END IF;
 IF _title IS NULL OR char_length(_title) NOT BETWEEN 1 AND 80 OR _options IS NULL OR jsonb_typeof(_options) <> 'object' OR octet_length(_options::text) > 1000000 OR (_html IS NOT NULL AND octet_length(_html) > 1200000) THEN RAISE EXCEPTION 'Invalid site'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text, 913));
 IF _id IS NULL OR _id='00000000-0000-0000-0000-000000000000'::uuid THEN
  IF (SELECT count(*) FROM public.builder_sites WHERE user_id=actor) >= 50 THEN RAISE EXCEPTION 'Site limit reached'; END IF;
  INSERT INTO public.builder_sites(user_id,title,options,published_html) VALUES(actor,_title,_options,NULLIF(_html,'')) RETURNING id INTO result;
 ELSE
  UPDATE public.builder_sites SET title=_title,options=_options,published_html=NULLIF(_html,''),updated_at=now() WHERE id=_id AND user_id=actor RETURNING id INTO result;
  IF result IS NULL THEN RAISE EXCEPTION 'Site not found'; END IF;
 END IF;
 RETURN result;
END $$;