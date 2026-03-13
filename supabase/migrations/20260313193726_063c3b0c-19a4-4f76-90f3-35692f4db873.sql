
CREATE TABLE public.monthly_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_month text NOT NULL UNIQUE,
  total_delivered_orders integer NOT NULL DEFAULT 0,
  gross_revenue numeric NOT NULL DEFAULT 0,
  total_received numeric NOT NULL DEFAULT 0,
  total_pending numeric NOT NULL DEFAULT 0,
  total_pix numeric NOT NULL DEFAULT 0,
  total_card numeric NOT NULL DEFAULT 0,
  average_ticket numeric NOT NULL DEFAULT 0,
  invoices_issued integer NOT NULL DEFAULT 0,
  closed_by_user_id uuid,
  closed_at timestamptz DEFAULT now(),
  snapshot_json jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.monthly_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth can read monthly_balances" ON public.monthly_balances FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert monthly_balances" ON public.monthly_balances FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update monthly_balances" ON public.monthly_balances FOR UPDATE TO authenticated USING (true);

CREATE TRIGGER update_monthly_balances_updated_at
  BEFORE UPDATE ON public.monthly_balances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
