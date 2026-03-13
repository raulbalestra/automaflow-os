import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, FileText, Clock, CheckCircle, Truck, Receipt, DollarSign, CreditCard, TrendingUp, Calendar, Download, Loader2, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';

function getPeriodRange(period: string, customStart?: string, customEnd?: string) {
  const now = new Date();
  switch (period) {
    case 'today': {
      const s = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return { start: s, end: now };
    }
    case 'this_week': {
      const s = new Date(now);
      s.setDate(now.getDate() - now.getDay());
      s.setHours(0, 0, 0, 0);
      return { start: s, end: now };
    }
    case 'this_month': {
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
    }
    case 'last_month': {
      return {
        start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59),
      };
    }
    case 'custom': {
      const s = customStart ? new Date(customStart) : new Date(now.getFullYear(), now.getMonth(), 1);
      const e = customEnd ? new Date(customEnd + 'T23:59:59') : now;
      return { start: s, end: e };
    }
    default:
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
  }
}

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR') : '-');

interface PeriodOrder {
  id: string;
  os_number: string;
  client_name: string;
  updated_at: string;
  total_geral: number;
  payment_status: string | null;
  payment_method: string | null;
  payment_amount: number | null;
  has_invoice: boolean;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [counts, setCounts] = useState({ draft: 0, in_progress: 0, ready: 0, delivered: 0, invoiced: 0 });
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [fin, setFin] = useState({ grossRevenue: 0, totalReceived: 0, totalPending: 0, averageTicket: 0, deliveryCount: 0, totalPix: 0, totalCard: 0, invoicesIssued: 0 });
  const [periodOrders, setPeriodOrders] = useState<PeriodOrder[]>([]);
  const [balanceHistory, setBalanceHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [closingBalance, setClosingBalance] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const { start, end } = useMemo(() => getPeriodRange(period, customStart, customEnd), [period, customStart, customEnd]);

  useEffect(() => { loadCounts(); }, []);
  useEffect(() => { loadFinancialData(); }, [start, end]);
  useEffect(() => { loadBalanceHistory(); }, []);

  const loadCounts = async () => {
    const { data: orders } = await supabase.from('service_orders').select('status');
    const { count: invoiced } = await supabase.from('invoices').select('*', { count: 'exact', head: true }).eq('status', 'ISSUED');
    if (orders) {
      setCounts({
        draft: orders.filter(o => o.status === 'DRAFT').length,
        in_progress: orders.filter(o => o.status === 'IN_PROGRESS').length,
        ready: orders.filter(o => o.status === 'READY').length,
        delivered: orders.filter(o => o.status === 'DELIVERED').length,
        invoiced: invoiced || 0,
      });
    }
  };

  const loadFinancialData = async () => {
    setLoading(true);
    const sIso = start.toISOString();
    const eIso = end.toISOString();

    const { data: deliveredOrders } = await supabase
      .from('service_orders')
      .select('id, os_number, updated_at, total_geral, clients(nome_completo)')
      .eq('status', 'DELIVERED')
      .gte('updated_at', sIso)
      .lte('updated_at', eIso);

    const { data: payments } = await supabase
      .from('service_order_payments')
      .select('*')
      .gte('created_at', sIso)
      .lte('created_at', eIso);

    const { count: invoicesCount } = await supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'ISSUED')
      .gte('issued_at', sIso)
      .lte('issued_at', eIso);

    const grossRevenue = (deliveredOrders || []).reduce((s, o) => s + (Number(o.total_geral) || 0), 0);
    const deliveryCount = (deliveredOrders || []).length;
    const paid = (payments || []).filter(p => p.status === 'PAID');
    const pending = (payments || []).filter(p => p.status === 'PENDING');
    const totalReceived = paid.reduce((s, p) => s + Number(p.amount), 0);
    const totalPending = pending.reduce((s, p) => s + Number(p.amount), 0);
    const totalPix = paid.filter(p => p.method === 'PIX').reduce((s, p) => s + Number(p.amount), 0);
    const totalCard = paid.filter(p => p.method === 'CARD').reduce((s, p) => s + Number(p.amount), 0);
    const averageTicket = deliveryCount > 0 ? grossRevenue / deliveryCount : 0;

    setFin({ grossRevenue, totalReceived, totalPending, averageTicket, deliveryCount, totalPix, totalCard, invoicesIssued: invoicesCount || 0 });

    // Build period orders list
    const orderIds = (deliveredOrders || []).map(o => o.id);
    const { data: allPay } = orderIds.length > 0
      ? await supabase.from('service_order_payments').select('*').in('service_order_id', orderIds)
      : { data: [] as any[] };
    const { data: allInv } = orderIds.length > 0
      ? await supabase.from('invoices').select('service_order_id, status').in('service_order_id', orderIds)
      : { data: [] as any[] };

    setPeriodOrders((deliveredOrders || []).map(o => {
      const pay = (allPay || []).find(p => p.service_order_id === o.id);
      const inv = (allInv || []).find(i => i.service_order_id === o.id && i.status === 'ISSUED');
      return {
        id: o.id,
        os_number: o.os_number,
        client_name: (o.clients as any)?.nome_completo || '-',
        updated_at: o.updated_at || '',
        total_geral: Number(o.total_geral) || 0,
        payment_status: pay?.status || null,
        payment_method: pay?.method || null,
        payment_amount: pay ? Number(pay.amount) : null,
        has_invoice: !!inv,
      };
    }));
    setLoading(false);
  };

  const loadBalanceHistory = async () => {
    const { data } = await (supabase.from('monthly_balances' as any) as any)
      .select('*')
      .order('reference_month', { ascending: false })
      .limit(12);
    setBalanceHistory(data || []);
  };

  const handleCloseBalance = async () => {
    setClosingBalance(true);
    const refMonth = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;

    const { data: existing } = await (supabase.from('monthly_balances' as any) as any)
      .select('id')
      .eq('reference_month', refMonth)
      .maybeSingle();

    const balanceData: any = {
      reference_month: refMonth,
      total_delivered_orders: fin.deliveryCount,
      gross_revenue: fin.grossRevenue,
      total_received: fin.totalReceived,
      total_pending: fin.totalPending,
      total_pix: fin.totalPix,
      total_card: fin.totalCard,
      average_ticket: fin.averageTicket,
      invoices_issued: fin.invoicesIssued,
      closed_by_user_id: user?.id,
      closed_at: new Date().toISOString(),
      snapshot_json: { orders: periodOrders, financial: fin },
    };

    let error;
    if (existing?.id) {
      const res = await (supabase.from('monthly_balances' as any) as any).update(balanceData).eq('id', existing.id);
      error = res.error;
    } else {
      const res = await (supabase.from('monthly_balances' as any) as any).insert(balanceData);
      error = res.error;
    }

    if (error) {
      toast.error('Erro ao fechar balanço: ' + error.message);
    } else {
      toast.success(`Balanço de ${refMonth} fechado com sucesso!`);
      await supabase.from('audit_logs').insert({
        action: existing?.id ? 'MONTHLY_BALANCE_UPDATED' : 'MONTHLY_BALANCE_CLOSED',
        entity_type: 'monthly_balance',
        entity_id: refMonth,
        user_id: user?.id,
        meta_json: balanceData as any,
      });
      loadBalanceHistory();
    }
    setClosingBalance(false);
    setShowCloseConfirm(false);
  };

  const handleSearch = () => {
    if (search.trim()) navigate(`/os?q=${encodeURIComponent(search.trim())}`);
  };

  const statusCards = [
    { label: 'Rascunho', value: counts.draft, icon: FileText, color: 'text-muted-foreground' },
    { label: 'Em Andamento', value: counts.in_progress, icon: Clock, color: 'text-accent' },
    { label: 'Prontas', value: counts.ready, icon: CheckCircle, color: 'text-green-500' },
    { label: 'Entregues', value: counts.delivered, icon: Truck, color: 'text-primary' },
    { label: 'Faturadas', value: counts.invoiced, icon: Receipt, color: 'text-green-500' },
  ];

  const financialCards = [
    { label: 'Faturamento Bruto', value: fmt(fin.grossRevenue), icon: DollarSign },
    { label: 'Total Recebido', value: fmt(fin.totalReceived), icon: TrendingUp },
    { label: 'Valor Pendente', value: fmt(fin.totalPending), icon: Clock },
    { label: 'Ticket Médio', value: fmt(fin.averageTicket), icon: BarChart3 },
    { label: 'Entregas no Período', value: fin.deliveryCount.toString(), icon: Truck },
    { label: 'NF-e Emitidas', value: fin.invoicesIssued.toString(), icon: Receipt },
    { label: 'Recebido (Pix)', value: fmt(fin.totalPix), icon: DollarSign },
    { label: 'Recebido (Cartão)', value: fmt(fin.totalCard), icon: CreditCard },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visão geral da oficina</p>
        </div>
        <Button onClick={() => navigate('/os/nova')} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />
          Nova OS
        </Button>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar OS, cliente, placa..." className="pl-10" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
        </div>
        <Button variant="outline" onClick={handleSearch}>Buscar</Button>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {statusCards.map(card => (
          <Card key={card.label} className="glass-card">
            <CardContent className="p-4 text-center">
              <card.icon className={`h-6 w-6 mx-auto mb-2 ${card.color}`} />
              <p className="text-2xl font-bold font-heading">{card.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{card.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Financial Summary */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-heading flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Resumo Financeiro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-4">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Hoje</SelectItem>
                <SelectItem value="this_week">Esta semana</SelectItem>
                <SelectItem value="this_month">Este mês</SelectItem>
                <SelectItem value="last_month">Mês anterior</SelectItem>
                <SelectItem value="custom">Personalizado</SelectItem>
              </SelectContent>
            </Select>
            {period === 'custom' && (
              <div className="flex gap-2">
                <Input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-40" />
                <Input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-40" />
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {financialCards.map(card => (
                <Card key={card.label} className="bg-muted/50">
                  <CardContent className="p-3 text-center">
                    <card.icon className="h-5 w-5 mx-auto mb-1 text-accent" />
                    <p className="text-lg font-bold font-heading">{card.value}</p>
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Period Orders */}
      {!loading && periodOrders.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-heading">OS Entregues no Período</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium">OS</th>
                    <th className="pb-2 font-medium">Cliente</th>
                    <th className="pb-2 font-medium hidden md:table-cell">Entrega</th>
                    <th className="pb-2 font-medium">Valor</th>
                    <th className="pb-2 font-medium">Pgto</th>
                    <th className="pb-2 font-medium hidden md:table-cell">NF-e</th>
                  </tr>
                </thead>
                <tbody>
                  {periodOrders.map(o => (
                    <tr key={o.id} className="border-b border-muted cursor-pointer hover:bg-muted/30" onClick={() => navigate(`/os/${o.id}`)}>
                      <td className="py-2 font-mono text-xs">{o.os_number}</td>
                      <td className="py-2 truncate max-w-[120px]">{o.client_name}</td>
                      <td className="py-2 hidden md:table-cell">{fmtDate(o.updated_at)}</td>
                      <td className="py-2">{fmt(o.total_geral)}</td>
                      <td className="py-2">
                        <Badge variant={o.payment_status === 'PAID' ? 'default' : 'secondary'} className="text-xs">
                          {o.payment_status === 'PAID' ? (o.payment_method === 'PIX' ? 'Pix' : 'Cartão') : (o.payment_status ? 'Pendente' : 'S/ pgto')}
                        </Badge>
                      </td>
                      <td className="py-2 hidden md:table-cell">
                        <Badge variant={o.has_invoice ? 'default' : 'outline'} className="text-xs">
                          {o.has_invoice ? 'Sim' : 'Não'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Monthly Balance */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-heading">Fechamento Mensal</CardTitle>
            <Button onClick={() => setShowCloseConfirm(true)} className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={closingBalance}>
              {closingBalance ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
              Fechar Balanço
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {balanceHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum balanço fechado ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium">Mês</th>
                    <th className="pb-2 font-medium">Entregas</th>
                    <th className="pb-2 font-medium">Bruto</th>
                    <th className="pb-2 font-medium">Recebido</th>
                    <th className="pb-2 font-medium hidden md:table-cell">Pendente</th>
                    <th className="pb-2 font-medium hidden md:table-cell">Fechado em</th>
                  </tr>
                </thead>
                <tbody>
                  {balanceHistory.map((b: any) => (
                    <tr key={b.id} className="border-b border-muted">
                      <td className="py-2 font-mono">{b.reference_month}</td>
                      <td className="py-2">{b.total_delivered_orders}</td>
                      <td className="py-2">{fmt(Number(b.gross_revenue))}</td>
                      <td className="py-2">{fmt(Number(b.total_received))}</td>
                      <td className="py-2 hidden md:table-cell">{fmt(Number(b.total_pending))}</td>
                      <td className="py-2 hidden md:table-cell">{fmtDate(b.closed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Close Confirm */}
      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Fechar balanço mensal?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso irá gerar um snapshot do período atual com os dados financeiros consolidados. Se já existir um balanço para este mês, ele será atualizado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleCloseBalance}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
