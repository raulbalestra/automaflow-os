import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, ClipboardList, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/validators';

const STATUSES = [
  { value: 'DRAFT',     label: 'Rascunho'       },
  { value: 'SENT',      label: 'Enviado'         },
  { value: 'APPROVED',  label: 'Aprovado'        },
  { value: 'REJECTED',  label: 'Recusado'        },
  { value: 'EXPIRED',   label: 'Expirado'        },
  { value: 'CONVERTED', label: 'Convertido em OS'},
];

interface QuoteRow {
  id: string;
  quote_number: string;
  status: string;
  reclamacao: string;
  total_geral: number;
  created_at: string;
  clients: { nome_completo: string } | null;
  vehicles: { placa: string; modelo: string | null } | null;
}

export default function Quotations() {
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase.from('quotations' as any) as any)
      .select('id, quote_number, status, reclamacao, total_geral, created_at, clients(nome_completo), vehicles(placa, modelo)')
      .order('created_at', { ascending: false });
    setQuotes(data || []);
    setLoading(false);
  };

  const filtered = quotes.filter((q: QuoteRow) => {
    const matchSearch =
      q.quote_number?.toLowerCase().includes(search.toLowerCase()) ||
      q.clients?.nome_completo?.toLowerCase().includes(search.toLowerCase()) ||
      q.vehicles?.placa?.toLowerCase().includes(search.toLowerCase()) ||
      q.reclamacao?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || q.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">Orçamentos</h1>
        <Button onClick={() => navigate('/orcamentos/novo')} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />Novo Orçamento
        </Button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por número, cliente, placa..." className="pl-10" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos</SelectItem>
            {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {!loading && <p className="text-xs text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'orçamento' : 'orçamentos'}</p>}

      {loading ? (
        <p className="text-center text-muted-foreground py-8">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Nenhum orçamento encontrado</p>
          <Button className="mt-4" onClick={() => navigate('/orcamentos/novo')}>
            <Plus className="h-4 w-4 mr-2" />Criar primeiro orçamento
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((q: QuoteRow) => (
            <Card key={q.id} className="glass-card cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/orcamentos/${q.id}`)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-semibold text-sm">{q.quote_number}</span>
                    <StatusBadge status={q.status} />
                  </div>
                  <p className="text-sm truncate">{q.clients?.nome_completo}</p>
                  {q.vehicles && (
                    <p className="text-xs text-muted-foreground font-mono">{q.vehicles.placa}{q.vehicles.modelo ? ` · ${q.vehicles.modelo}` : ''}</p>
                  )}
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{q.reclamacao}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold">{formatCurrency(q.total_geral || 0)}</p>
                  {q.created_at && <p className="text-xs text-muted-foreground">{new Date(q.created_at).toLocaleDateString('pt-BR')}</p>}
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
