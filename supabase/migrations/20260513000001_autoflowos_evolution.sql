-- =============================================
-- AutoFlowOS Evolution — Fase 1
-- =============================================

-- =============================================
-- VEHICLES — new fields
-- =============================================
ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS combustivel TEXT,
  ADD COLUMN IF NOT EXISTS chassi TEXT,
  ADD COLUMN IF NOT EXISTS observacoes TEXT,
  ADD COLUMN IF NOT EXISTS proxima_revisao_km INTEGER;

-- =============================================
-- QUOTATIONS (Orçamentos)
-- =============================================
CREATE SEQUENCE IF NOT EXISTS orc_number_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_quote_number()
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE next_val INTEGER;
BEGIN
  next_val := nextval('orc_number_seq');
  RETURN 'ORC-' || LPAD(next_val::TEXT, 6, '0');
END;
$$;

CREATE TABLE IF NOT EXISTS public.quotations (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_number   TEXT NOT NULL UNIQUE DEFAULT public.generate_quote_number(),
  client_id      UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  vehicle_id     UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  status         TEXT NOT NULL DEFAULT 'DRAFT',
  reclamacao     TEXT NOT NULL,
  observacoes    TEXT,
  mao_de_obra_valor DECIMAL(10,2) DEFAULT 0,
  desconto       DECIMAL(10,2) DEFAULT 0,
  total_pecas    DECIMAL(10,2) DEFAULT 0,
  total_geral    DECIMAL(10,2) DEFAULT 0,
  validade_dias  INTEGER DEFAULT 7,
  converted_to_os_id UUID REFERENCES public.service_orders(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read quotations"  ON public.quotations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert quotations" ON public.quotations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update quotations" ON public.quotations FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete quotations" ON public.quotations FOR DELETE TO authenticated USING (true);

CREATE TRIGGER update_quotations_updated_at
  BEFORE UPDATE ON public.quotations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- QUOTATION ITEMS
-- =============================================
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id   UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  descricao      TEXT NOT NULL,
  quantidade     DECIMAL(10,3) NOT NULL DEFAULT 1,
  valor_unitario DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_item     DECIMAL(10,2) GENERATED ALWAYS AS (quantidade * valor_unitario) STORED,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read quotation_items"  ON public.quotation_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert quotation_items" ON public.quotation_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update quotation_items" ON public.quotation_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete quotation_items" ON public.quotation_items FOR DELETE TO authenticated USING (true);

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_service_orders_status     ON public.service_orders(status);
CREATE INDEX IF NOT EXISTS idx_service_orders_client_id  ON public.service_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_service_orders_created_at ON public.service_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_vehicles_placa            ON public.vehicles(placa);
CREATE INDEX IF NOT EXISTS idx_clients_telefone          ON public.clients(telefone);
CREATE INDEX IF NOT EXISTS idx_quotations_client_id      ON public.quotations(client_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status         ON public.quotations(status);
