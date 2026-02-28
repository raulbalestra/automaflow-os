
-- =============================================
-- GearTech Premium - Complete Database Schema
-- =============================================

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- =============================================
-- PROFILES (linked to auth.users)
-- =============================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "All authenticated can read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff')
  );
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- CLIENTS
-- =============================================
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_completo TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  telefone TEXT NOT NULL,
  email TEXT,
  cep TEXT NOT NULL,
  rua TEXT,
  numero TEXT,
  bairro TEXT,
  cidade TEXT,
  estado TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read clients" ON public.clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert clients" ON public.clients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update clients" ON public.clients FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete clients" ON public.clients FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- VEHICLES
-- =============================================
CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  placa TEXT NOT NULL,
  marca TEXT,
  modelo TEXT,
  ano TEXT,
  cor TEXT,
  km_atual INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read vehicles" ON public.vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert vehicles" ON public.vehicles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update vehicles" ON public.vehicles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete vehicles" ON public.vehicles FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- SERVICE ORDERS
-- =============================================
CREATE SEQUENCE IF NOT EXISTS os_number_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_os_number()
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE next_val INTEGER;
BEGIN
  next_val := nextval('os_number_seq');
  RETURN 'GT-' || LPAD(next_val::TEXT, 6, '0');
END;
$$;

CREATE TABLE public.service_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  os_number TEXT NOT NULL UNIQUE DEFAULT public.generate_os_number(),
  client_id UUID NOT NULL REFERENCES public.clients(id),
  vehicle_id UUID REFERENCES public.vehicles(id),
  status TEXT NOT NULL DEFAULT 'DRAFT',
  reclamacao_cliente TEXT NOT NULL,
  observacoes TEXT,
  mao_de_obra_valor DECIMAL(10,2) DEFAULT 0,
  total_pecas DECIMAL(10,2) DEFAULT 0,
  total_geral DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read service_orders" ON public.service_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert service_orders" ON public.service_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update service_orders" ON public.service_orders FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete service_orders" ON public.service_orders FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_service_orders_updated_at BEFORE UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- SERVICE ORDER ITEMS
-- =============================================
CREATE TABLE public.service_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id UUID NOT NULL REFERENCES public.service_orders(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  quantidade DECIMAL(10,2) NOT NULL DEFAULT 1,
  valor_unitario DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_item DECIMAL(10,2) GENERATED ALWAYS AS (quantidade * valor_unitario) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.service_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read so_items" ON public.service_order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert so_items" ON public.service_order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update so_items" ON public.service_order_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete so_items" ON public.service_order_items FOR DELETE TO authenticated USING (true);

-- =============================================
-- CHECKLISTS
-- =============================================
CREATE TABLE public.checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id UUID NOT NULL REFERENCES public.service_orders(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  checklist_template_version TEXT DEFAULT '1.0',
  completed BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read checklists" ON public.checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert checklists" ON public.checklists FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update checklists" ON public.checklists FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete checklists" ON public.checklists FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_checklists_updated_at BEFORE UPDATE ON public.checklists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- CHECKLIST ITEMS
-- =============================================
CREATE TABLE public.checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id UUID NOT NULL REFERENCES public.checklists(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NA',
  comment TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read checklist_items" ON public.checklist_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert checklist_items" ON public.checklist_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update checklist_items" ON public.checklist_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth can delete checklist_items" ON public.checklist_items FOR DELETE TO authenticated USING (true);

-- =============================================
-- CHECKLIST PHOTOS
-- =============================================
CREATE TABLE public.checklist_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id UUID NOT NULL REFERENCES public.checklists(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.checklist_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read checklist_photos" ON public.checklist_photos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert checklist_photos" ON public.checklist_photos FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can delete checklist_photos" ON public.checklist_photos FOR DELETE TO authenticated USING (true);

-- =============================================
-- INVOICES (NF-e)
-- =============================================
CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 1;

CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id UUID NOT NULL REFERENCES public.service_orders(id),
  invoice_number INTEGER NOT NULL DEFAULT nextval('invoice_number_seq'),
  series TEXT DEFAULT '1',
  access_key TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  provider TEXT DEFAULT 'MOCK',
  payload_json JSONB,
  response_json JSONB,
  danfe_pdf_url TEXT,
  issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read invoices" ON public.invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert invoices" ON public.invoices FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth can update invoices" ON public.invoices FOR UPDATE TO authenticated USING (true);
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- AUDIT LOG
-- =============================================
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  meta_json JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth can read audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth can insert audit_logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- =============================================
-- STORAGE BUCKET FOR PHOTOS
-- =============================================
INSERT INTO storage.buckets (id, name, public) VALUES ('checklist-photos', 'checklist-photos', true);

CREATE POLICY "Auth can upload checklist photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'checklist-photos');
CREATE POLICY "Anyone can view checklist photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'checklist-photos');
CREATE POLICY "Auth can delete checklist photos" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'checklist-photos');
