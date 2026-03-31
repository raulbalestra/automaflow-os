-- =============================================
-- GearTech Premium - Security & Fiscal Integrity Fixes
-- =============================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()), false);
$$;

-- TRIGGER: Recalculate OS totals from items (prevents frontend from sending fake totals)
CREATE OR REPLACE FUNCTION public.recalculate_os_totals()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_os_id UUID;
BEGIN
  target_os_id := COALESCE(NEW.service_order_id, OLD.service_order_id);
  UPDATE public.service_orders SET
    total_pecas = (SELECT COALESCE(SUM(total_item),0) FROM public.service_order_items WHERE service_order_id = target_os_id),
    total_geral = mao_de_obra_valor + (SELECT COALESCE(SUM(total_item),0) FROM public.service_order_items WHERE service_order_id = target_os_id)
  WHERE id = target_os_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS recalculate_os_totals_trigger ON public.service_order_items;
CREATE TRIGGER recalculate_os_totals_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.service_order_items
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_os_totals();

CREATE OR REPLACE FUNCTION public.recalculate_total_geral()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.total_geral := NEW.mao_de_obra_valor + NEW.total_pecas;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recalculate_total_geral_trigger ON public.service_orders;
CREATE TRIGGER recalculate_total_geral_trigger
  BEFORE UPDATE OF mao_de_obra_valor ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_total_geral();

-- AUDIT LOGS: Immutable, user_id = auth.uid() only
DROP POLICY IF EXISTS "Auth can read audit_logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Auth can insert audit_logs" ON public.audit_logs;
CREATE POLICY "Admin reads all audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Staff reads own audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Insert audit_log own uid only" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- SERVICE ORDERS: apenas admin pode deletar
DROP POLICY IF EXISTS "Auth can delete service_orders" ON public.service_orders;
CREATE POLICY "Only admin can delete service_orders" ON public.service_orders FOR DELETE TO authenticated USING (public.is_admin());

-- SERVICE ORDER ITEMS: apenas admin pode deletar
DROP POLICY IF EXISTS "Auth can delete so_items" ON public.service_order_items;
CREATE POLICY "Only admin can delete so_items" ON public.service_order_items FOR DELETE TO authenticated USING (public.is_admin());

-- INVOICES: apenas admin pode atualizar/cancelar
DROP POLICY IF EXISTS "Auth can update invoices" ON public.invoices;
DROP POLICY IF EXISTS "Auth can delete invoices" ON public.invoices;
CREATE POLICY "Only admin can update invoices" ON public.invoices FOR UPDATE TO authenticated USING (public.is_admin());
CREATE POLICY "Only admin can delete invoices" ON public.invoices FOR DELETE TO authenticated USING (public.is_admin());

-- PAYMENTS: imutavel apos PAID
DROP POLICY IF EXISTS "Auth can update payments" ON public.service_order_payments;
DROP POLICY IF EXISTS "Auth can delete payments" ON public.service_order_payments;
CREATE POLICY "Admin can update any payment" ON public.service_order_payments FOR UPDATE TO authenticated USING (public.is_admin());
CREATE POLICY "Staff can update pending payments only" ON public.service_order_payments FOR UPDATE TO authenticated USING (status = 'PENDING');
CREATE POLICY "Only admin can delete payments" ON public.service_order_payments FOR DELETE TO authenticated USING (public.is_admin());

-- CLIENTS / VEHICLES: apenas admin pode deletar
DROP POLICY IF EXISTS "Auth can delete clients" ON public.clients;
CREATE POLICY "Only admin can delete clients" ON public.clients FOR DELETE TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Auth can delete vehicles" ON public.vehicles;
CREATE POLICY "Only admin can delete vehicles" ON public.vehicles FOR DELETE TO authenticated USING (public.is_admin());

-- CHECKLISTS: apenas admin pode deletar
DROP POLICY IF EXISTS "Auth can delete checklists" ON public.checklists;
CREATE POLICY "Only admin can delete checklists" ON public.checklists FOR DELETE TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Auth can delete checklist_items" ON public.checklist_items;
CREATE POLICY "Only admin can delete checklist_items" ON public.checklist_items FOR DELETE TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Auth can delete checklist_photos" ON public.checklist_photos;
CREATE POLICY "Only admin can delete checklist_photos" ON public.checklist_photos FOR DELETE TO authenticated USING (public.is_admin());
