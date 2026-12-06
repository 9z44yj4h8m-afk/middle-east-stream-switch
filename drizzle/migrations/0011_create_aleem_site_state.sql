CREATE TABLE public.aleem_site_state (
  id text PRIMARY KEY,
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.aleem_site_state TO anon, authenticated;
GRANT ALL ON public.aleem_site_state TO service_role;

ALTER TABLE public.aleem_site_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads Aleem site state"
ON public.aleem_site_state
FOR SELECT
TO anon, authenticated
USING (true);