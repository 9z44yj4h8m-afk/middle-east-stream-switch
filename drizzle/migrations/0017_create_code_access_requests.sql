CREATE TABLE public.code_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  device_hash text NOT NULL UNIQUE CHECK (device_hash ~ '^[0-9a-f]{64}$'),
  decision_hash text NOT NULL CHECK (decision_hash ~ '^[0-9a-f]{64}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE INDEX code_access_requests_created_idx ON public.code_access_requests (created_at DESC, id);

REVOKE ALL ON public.code_access_requests FROM anon, authenticated;
GRANT ALL ON public.code_access_requests TO service_role;
ALTER TABLE public.code_access_requests ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.code_access_requests IS 'Code editor subscription requests; reached only by server code after checking the device cookie, the emailed decision token or the owner session.';