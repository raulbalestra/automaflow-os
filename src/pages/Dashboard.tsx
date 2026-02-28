import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Search, FileText, Clock, CheckCircle, Truck, Receipt } from 'lucide-react';

interface DashboardCounts {
  draft: number;
  in_progress: number;
  ready: number;
  delivered: number;
  invoiced: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<DashboardCounts>({ draft: 0, in_progress: 0, ready: 0, delivered: 0, invoiced: 0 });
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadCounts();
  }, []);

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

  const handleSearch = () => {
    if (search.trim()) navigate(`/os?q=${encodeURIComponent(search.trim())}`);
  };

  const cards = [
    { label: 'Rascunho', value: counts.draft, icon: FileText, color: 'text-muted-foreground' },
    { label: 'Em Andamento', value: counts.in_progress, icon: Clock, color: 'text-accent' },
    { label: 'Prontas', value: counts.ready, icon: CheckCircle, color: 'text-success' },
    { label: 'Entregues', value: counts.delivered, icon: Truck, color: 'text-primary' },
    { label: 'Faturadas', value: counts.invoiced, icon: Receipt, color: 'text-success' },
  ];

  return (
    <div className="space-y-6">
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
          <Input
            placeholder="Buscar OS, cliente, placa..."
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <Button variant="outline" onClick={handleSearch}>Buscar</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {cards.map(card => (
          <Card key={card.label} className="glass-card">
            <CardContent className="p-4 text-center">
              <card.icon className={`h-6 w-6 mx-auto mb-2 ${card.color}`} />
              <p className="text-2xl font-bold font-heading">{card.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{card.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
