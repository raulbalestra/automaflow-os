import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Search, FileText, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/validators';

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
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    const { data } = await supabase
      .from('service_orders')
      .select('id, os_number, status, reclamacao_cliente, total_geral, created_at, clients(nome_completo), vehicles(placa, modelo)')
      .order('created_at', { ascending: false });
    setOrders((data as unknown as OSRow[]) || []);
    setLoading(false);
  };

  const filtered = orders.filter(o =>
    o.os_number.toLowerCase().includes(search.toLowerCase()) ||
    o.clients?.nome_completo?.toLowerCase().includes(search.toLowerCase()) ||
    o.vehicles?.placa?.toLowerCase().includes(search.toLowerCase()) ||
    o.reclamacao_cliente.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">Ordens de Serviço</h1>
        <Button onClick={() => navigate('/os/nova')} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />Nova OS
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar OS, cliente, placa..." className="pl-10" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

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
            <Card key={order.id} className="glass-card cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/os/${order.id}`)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-heading font-semibold text-sm">{order.os_number}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-sm truncate">{order.clients?.nome_completo}</p>
                  {order.vehicles && <p className="text-xs text-muted-foreground">{order.vehicles.placa} - {order.vehicles.modelo}</p>}
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{order.reclamacao_cliente}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold">{formatCurrency(order.total_geral || 0)}</p>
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
