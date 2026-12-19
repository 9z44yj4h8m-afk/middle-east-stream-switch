CREATE TABLE public.code_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  files jsonb NOT NULL CHECK (octet_length(files::text) <= 700000),
  published_slug text UNIQUE CHECK (published_slug ~ '^[a-z0-9]{8,16}$'),
  published_html text CHECK (octet_length(published_html) <= 700000),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX code_projects_user_id_idx ON public.code_projects (user_id, updated_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.code_projects TO authenticated;
GRANT ALL ON public.code_projects TO service_role;

ALTER TABLE public.code_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their code projects" ON public.code_projects
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners create their code projects" ON public.code_projects
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners update their code projects" ON public.code_projects
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners delete their code projects" ON public.code_projects
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.get_published_code_site(_slug text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT published_html FROM public.code_projects
  WHERE published_slug = _slug AND published_html IS NOT NULL
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_published_code_site(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_code_site(text) TO anon, authenticated, service_role;