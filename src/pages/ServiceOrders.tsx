import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, FileText, ChevronRight, Filter, X } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/validators';

const ALL_STATUSES = [
  { value: 'DRAFT',        label: 'Rascunho' },
  { value: 'IN_PROGRESS',  label: 'Em Andamento' },
  { value: 'WAITING_PART', label: 'Aguardando Peça' },
  { value: 'READY',        label: 'Pronto p/ Retirada' },
  { value: 'DELIVERED',    label: 'Entregue' },
  { value: 'CANCELED',     label: 'Cancelada' },
];

interface OSRow {
  id: string;
  os_number: string;
  status: string;
  reclamacao_cliente: string;
  total_geral: number | null;
  created_at: string | null;
  clients: { nome_completo: string } | null;
  vehicles: { placa: string; modelo: string | null } | null;
}

export default function ServiceOrders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OSRow[]>([]);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('service_orders')
      .select('id, os_number, status, reclamacao_cliente, total_geral, created_at, clients(nome_completo), vehicles(placa, modelo)')
      .order('created_at', { ascending: false });
    setOrders((data as unknown as OSRow[]) || []);
    setLoading(false);
  };

  const filtered = orders.filter(o => {
    const matchSearch =
      o.os_number.toLowerCase().includes(search.toLowerCase()) ||
      o.clients?.nome_completo?.toLowerCase().includes(search.toLowerCase()) ||
      o.vehicles?.placa?.toLowerCase().includes(search.toLowerCase()) ||
      o.reclamacao_cliente.toLowerCase().includes(search.toLowerCase());

    const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;

    const matchDateFrom = !dateFrom || (o.created_at && o.created_at >= new Date(dateFrom).toISOString());
    const matchDateTo = !dateTo || (o.created_at && o.created_at <= new Date(dateTo + 'T23:59:59').toISOString());

    return matchSearch && matchStatus && matchDateFrom && matchDateTo;
  });

  const hasFilters = statusFilter !== 'ALL' || dateFrom || dateTo;

  const clearFilters = () => {
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">Ordens de Serviço</h1>
        <Button onClick={() => navigate('/os/nova')} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />Nova OS
        </Button>
      </div>

      {/* Search + Filter toggle */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por OS, cliente, placa..."
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant={showFilters ? 'default' : 'outline'}
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className={showFilters ? 'bg-accent text-accent-foreground' : ''}
        >
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <Card className="glass-card">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Filtros</span>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs h-7">
                  <X className="h-3 w-3 mr-1" />Limpar
                </Button>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos os status</SelectItem>
                  {ALL_STATUSES.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data inicial</label>
                <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data final</label>
                <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results count */}
      {!loading && (
        <p className="text-xs text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}
          {hasFilters && ' (com filtros)'}
        </p>
      )}

      {/* List */}
      {loading ? (
        <p className="text-center text-muted-foreground py-8">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Nenhuma OS encontrada</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(order => (
            <Card
              key={order.id}
              className="glass-card cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/os/${order.id}`)}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-heading font-semibold text-sm font-mono">{order.os_number}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-sm truncate">{order.clients?.nome_completo}</p>
                  {order.vehicles && (
                    <p className="text-xs text-muted-foreground font-mono">{order.vehicles.placa}{order.vehicles.modelo ? ` · ${order.vehicles.modelo}` : ''}</p>
                  )}
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{order.reclamacao_cliente}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold">{formatCurrency(order.total_geral || 0)}</p>
                  {order.created_at && (
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString('pt-BR')}</p>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground mt-1 ml-auto" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
