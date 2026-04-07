
-- Helper function for admin check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
$$;

CREATE TABLE public.mechanics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.service_order_mechanics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id UUID NOT NULL REFERENCES public.service_orders(id) ON DELETE CASCADE,
  mechanic_id UUID NOT NULL REFERENCES public.mechanics(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(service_order_id, mechanic_id)
);

ALTER TABLE public.mechanics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_order_mechanics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mechanics"
  ON public.mechanics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Only admin can insert mechanics"
  ON public.mechanics FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Only admin can update mechanics"
  ON public.mechanics FOR UPDATE TO authenticated USING (public.is_admin());
CREATE POLICY "Only admin can delete mechanics"
  ON public.mechanics FOR DELETE TO authenticated USING (public.is_admin());

CREATE POLICY "Authenticated users can read service_order_mechanics"
  ON public.service_order_mechanics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert service_order_mechanics"
  ON public.service_order_mechanics FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can delete service_order_mechanics"
  ON public.service_order_mechanics FOR DELETE TO authenticated USING (true);

INSERT INTO public.mechanics (name) VALUES ('Javier'), ('Mauro');
