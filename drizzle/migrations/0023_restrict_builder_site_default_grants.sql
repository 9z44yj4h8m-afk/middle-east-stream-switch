REVOKE ALL ON public.builder_sites FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.builder_sites TO authenticated;
GRANT ALL ON public.builder_sites TO service_role;
REVOKE ALL ON FUNCTION public.save_builder_site(uuid,text,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_builder_site(uuid,text,jsonb,text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_published_builder_site(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_builder_site(text) TO anon,authenticated;