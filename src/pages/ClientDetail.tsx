import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Edit, Plus, Phone, Mail, MapPin, Car, FileText, MessageCircle, Clock, DollarSign, Fuel, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/validators';
import type { Tables } from '@/integrations/supabase/types';

type Client = Tables<'clients'>;
type Vehicle = Tables<'vehicles'> & { combustivel?: string; chassi?: string; observacoes?: string; proxima_revisao_km?: number };

interface OSRow {
  id: string;
  os_number: string;
  status: string;
  reclamacao_cliente: string;
  total_geral: number;
  created_at: string;
}

function openWhatsApp(phone: string, name: string) {
  const cleaned = phone.replace(/\D/g, '');
  const msg = encodeURIComponent(`Olá, ${name}! Tudo bem? Tem alguma dúvida ou precisa de algum serviço? Estamos à disposição. — AutoFlowOS`);
  window.open(`https://wa.me/55${cleaned}?text=${msg}`, '_blank');
}

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [orders, setOrders] = useState<OSRow[]>([]);
  const [stats, setStats] = useState({ totalOS: 0, totalGasto: 0, ultimaVisita: '' });

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    const [{ data: c }, { data: v }, { data: os }] = await Promise.all([
      supabase.from('clients').select('*').eq('id', id!).single(),
      supabase.from('vehicles').select('*').eq('client_id', id!).order('created_at', { ascending: false }),
      supabase.from('service_orders').select('id, os_number, status, reclamacao_cliente, total_geral, created_at')
        .eq('client_id', id!).order('created_at', { ascending: false }).limit(20),
    ]);
    if (c) setClient(c);
    setVehicles((v as Vehicle[]) || []);
    const osList = (os as OSRow[]) || [];
    setOrders(osList);

    const delivered = osList.filter(o => o.status === 'DELIVERED');
    const totalGasto = delivered.reduce((s, o) => s + Number(o.total_geral || 0), 0);
    const ultimaVisita = osList.length > 0 ? new Date(osList[0].created_at).toLocaleDateString('pt-BR') : '-';
    setStats({ totalOS: osList.length, totalGasto, ultimaVisita });
  };

  if (!client) return <p className="text-center py-8 text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/clientes')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />Clientes
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => openWhatsApp(client.telefone, client.nome_completo)}>
            <MessageCircle className="h-4 w-4 mr-1 text-green-500" />WhatsApp
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(`/clientes/${id}/editar`)}>
            <Edit className="h-4 w-4 mr-1" />Editar
          </Button>
        </div>
      </div>

      {/* Client card */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="font-heading text-xl">{client.nome_completo}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground font-mono">{client.cpf}</p>
          <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{client.telefone}</p>
          {client.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{client.email}</p>}
          {client.rua && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" />
              {client.rua}{client.numero ? `, ${client.numero}` : ''} — {client.bairro}, {client.cidade}/{client.estado}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="glass-card">
          <CardContent className="p-3 text-center">
            <FileText className="h-5 w-5 mx-auto mb-1 text-accent" />
            <p className="text-xl font-bold font-heading">{stats.totalOS}</p>
            <p className="text-xs text-muted-foreground">OS no total</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-3 text-center">
            <DollarSign className="h-5 w-5 mx-auto mb-1 text-green-500" />
            <p className="text-sm font-bold font-heading">{formatCurrency(stats.totalGasto)}</p>
            <p className="text-xs text-muted-foreground">Total gasto</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-3 text-center">
            <Clock className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
            <p className="text-xs font-bold font-heading">{stats.ultimaVisita}</p>
            <p className="text-xs text-muted-foreground">Última visita</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={() => navigate(`/orcamentos/novo?client_id=${id}`)} variant="outline" className="h-12">
          <FileText className="h-4 w-4 mr-2 text-orange-500" />Novo Orçamento
        </Button>
        <Button onClick={() => navigate(`/os/nova?client_id=${id}`)} className="h-12 bg-accent text-accent-foreground hover:bg-accent/90">
          <Plus className="h-4 w-4 mr-2" />Nova OS
        </Button>
      </div>

      {/* Vehicles */}
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-semibold">Veículos ({vehicles.length})</h2>
        <Button variant="outline" size="sm" onClick={() => navigate(`/clientes/${id}/veiculo/novo`)}>
          <Plus className="h-4 w-4 mr-1" />Adicionar
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Nenhum veículo cadastrado</p>
      ) : (
        <div className="space-y-2">
          {vehicles.map(v => (
            <Card key={v.id} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Car className="h-5 w-5 text-accent shrink-0" />
                  <div className="flex-1">
                    <p className="font-mono font-bold tracking-wider">{v.placa}</p>
                    <p className="text-sm text-muted-foreground">
                      {[v.marca, v.modelo, v.ano].filter(Boolean).join(' ')}
                      {v.cor ? ` · ${v.cor}` : ''}
                    </p>
                    <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                      {v.km_atual && <span>{v.km_atual.toLocaleString()} km</span>}
                      {(v as any).combustivel && (
                        <span className="flex items-center gap-1"><Fuel className="h-3 w-3" />{(v as any).combustivel}</span>
                      )}
                      {(v as any).proxima_revisao_km && (
                        <span>Próx. revisão: {(v as any).proxima_revisao_km.toLocaleString()} km</span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost" size="sm"
                    onClick={() => navigate(`/os/nova?client_id=${id}&vehicle_id=${v.id}`)}
                    className="text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />OS
                  </Button>
                </div>
                {(v as any).observacoes && (
                  <p className="text-xs text-muted-foreground mt-2 pl-8">{(v as any).observacoes}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* OS History */}
      {orders.length > 0 && (
        <>
          <h2 className="font-heading font-semibold">Histórico de OS</h2>
          <div className="space-y-2">
            {orders.map(o => (
              <Card
                key={o.id}
                className="glass-card cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigate(`/os/${o.id}`)}
              >
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-xs font-semibold">{o.os_number}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{o.reclamacao_cliente}</p>
                    <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold">{formatCurrency(o.total_geral || 0)}</p>
                    <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto mt-1" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
