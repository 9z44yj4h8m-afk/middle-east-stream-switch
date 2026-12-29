CREATE TABLE public.builder_sites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 slug text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(8), 'hex') CHECK (slug ~ '^[a-f0-9]{16}$'),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
 options jsonb NOT NULL CHECK (octet_length(options::text) <= 1000000),
 published_html text CHECK (octet_length(published_html) <= 1200000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX builder_sites_user_updated_idx ON public.builder_sites(user_id, updated_at DESC, id);
GRANT SELECT, DELETE ON public.builder_sites TO authenticated;
GRANT ALL ON public.builder_sites TO service_role;
ALTER TABLE public.builder_sites ENABLE ROW LEVEL SECURITY;
CREATE POLICY builder_sites_read_own ON public.builder_sites FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY builder_sites_delete_own ON public.builder_sites FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.save_builder_site(_id uuid, _title text, _options jsonb, _html text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid := auth.uid(); result uuid;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sign in to publish'; END IF;
 IF _title IS NULL OR char_length(_title) NOT BETWEEN 1 AND 80 OR _options IS NULL OR jsonb_typeof(_options) <> 'object' OR octet_length(_options::text) > 1000000 OR (_html IS NOT NULL AND octet_length(_html) > 1200000) THEN RAISE EXCEPTION 'Invalid site'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text, 913));
 IF _id IS NULL THEN
  IF (SELECT count(*) FROM public.builder_sites WHERE user_id=actor) >= 50 THEN RAISE EXCEPTION 'Site limit reached'; END IF;
  INSERT INTO public.builder_sites(user_id,title,options,published_html) VALUES(actor,_title,_options,_html) RETURNING id INTO result;
 ELSE
  UPDATE public.builder_sites SET title=_title,options=_options,published_html=_html,updated_at=now() WHERE id=_id AND user_id=actor RETURNING id INTO result;
  IF result IS NULL THEN RAISE EXCEPTION 'Site not found'; END IF;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.save_builder_site(uuid,text,jsonb,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_builder_site(uuid,text,jsonb,text) TO authenticated;
CREATE FUNCTION public.get_published_builder_site(_slug text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT published_html FROM public.builder_sites WHERE slug=_slug AND published_html IS NOT NULL LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_published_builder_site(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_builder_site(text) TO anon,authenticated;