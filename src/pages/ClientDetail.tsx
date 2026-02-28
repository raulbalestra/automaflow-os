import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Edit, Plus, Phone, Mail, MapPin, Car } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type Client = Tables<'clients'>;
type Vehicle = Tables<'vehicles'>;

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    const { data: c } = await supabase.from('clients').select('*').eq('id', id!).single();
    const { data: v } = await supabase.from('vehicles').select('*').eq('client_id', id!);
    if (c) setClient(c);
    setVehicles(v || []);
  };

  if (!client) return <p className="text-center py-8 text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/clientes')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />Clientes
        </button>
        <Button variant="outline" size="sm" onClick={() => navigate(`/clientes/${id}/editar`)}>
          <Edit className="h-4 w-4 mr-1" />Editar
        </Button>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="font-heading">{client.nome_completo}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p><span className="text-muted-foreground">CPF:</span> {client.cpf}</p>
          <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{client.telefone}</p>
          {client.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{client.email}</p>}
          {client.rua && (
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              {client.rua}{client.numero ? `, ${client.numero}` : ''} - {client.bairro}, {client.cidade}/{client.estado} - CEP {client.cep}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Vehicles */}
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-semibold">Veículos</h2>
        <Button variant="outline" size="sm" onClick={() => navigate(`/clientes/${id}/veiculo/novo`)}>
          <Plus className="h-4 w-4 mr-1" />Veículo
        </Button>
      </div>
      {vehicles.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Nenhum veículo cadastrado</p>
      ) : (
        <div className="space-y-2">
          {vehicles.map(v => (
            <Card key={v.id} className="glass-card">
              <CardContent className="p-4 flex items-center gap-3">
                <Car className="h-5 w-5 text-accent" />
                <div className="flex-1">
                  <p className="font-medium">{v.placa}</p>
                  <p className="text-xs text-muted-foreground">{v.marca} {v.modelo} {v.ano} {v.cor ? `- ${v.cor}` : ''}</p>
                </div>
                {v.km_atual && <span className="text-xs text-muted-foreground">{v.km_atual.toLocaleString()} km</span>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Button onClick={() => navigate(`/os/nova?client_id=${id}`)} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
        <Plus className="h-4 w-4 mr-2" />Criar OS para este cliente
      </Button>
    </div>
  );
}
