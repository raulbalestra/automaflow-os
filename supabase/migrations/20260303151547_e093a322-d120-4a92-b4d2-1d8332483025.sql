
-- Create service_order_payments table
CREATE TABLE public.service_order_payments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  service_order_id uuid NOT NULL UNIQUE REFERENCES public.service_orders(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'PENDING',
  method text NOT NULL,
  amount numeric NOT NULL,
  installments integer,
  card_brand text,
  pix_reference text,
  notes text,
  paid_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.service_order_payments ENABLE ROW LEVEL SECURITY;

-- RLS policies for authenticated users
CREATE POLICY "Auth can read payments" ON public.service_order_payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert payments" ON public.service_order_payments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update payments" ON public.service_order_payments FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete payments" ON public.service_order_payments FOR DELETE TO authenticated USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_service_order_payments_updated_at
  BEFORE UPDATE ON public.service_order_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
