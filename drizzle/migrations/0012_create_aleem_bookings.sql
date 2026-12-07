CREATE TABLE public.aleem_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 5 AND 20),
  plot_title text NOT NULL DEFAULT '' CHECK (char_length(plot_title) <= 120),
  price text NOT NULL DEFAULT '' CHECK (char_length(price) <= 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX aleem_bookings_created_at_idx ON public.aleem_bookings (created_at DESC);
GRANT ALL ON public.aleem_bookings TO service_role;
ALTER TABLE public.aleem_bookings ENABLE ROW LEVEL SECURITY;