CREATE TABLE public.aleem1_site (
  id text PRIMARY KEY,
  state jsonb,
  pin_hash text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.aleem1_site TO service_role;
ALTER TABLE public.aleem1_site ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.aleem1_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  interest text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  msg text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX aleem1_leads_created_at_idx ON public.aleem1_leads (created_at DESC);
GRANT ALL ON public.aleem1_leads TO service_role;
ALTER TABLE public.aleem1_leads ENABLE ROW LEVEL SECURITY;