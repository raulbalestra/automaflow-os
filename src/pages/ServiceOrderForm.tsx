import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Loader2, Save, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';

type Client = Tables<'clients'>;
type Vehicle = Tables<'vehicles'>;

interface ItemRow {
  descricao: string;
  quantidade: number;
  valor_unitario: number;
}

export default function ServiceOrderForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const preselectedClientId = searchParams.get('client_id');

  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clientId, setClientId] = useState(preselectedClientId || '');
  const [vehicleId, setVehicleId] = useState('');
  const [reclamacao, setReclamacao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [maoDeObra, setMaoDeObra] = useState('');
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [clientSearch, setClientSearch] = useState('');

  useEffect(() => {
    supabase.from('clients').select('*').order('nome_completo').then(({ data }) => setClients(data || []));
  }, []);

  useEffect(() => {
    if (clientId) {
      supabase.from('vehicles').select('*').eq('client_id', clientId).then(({ data }) => setVehicles(data || []));
    } else {
      setVehicles([]);
      setVehicleId('');
    }
  }, [clientId]);

  const addItem = () => setItems([...items, { descricao: '', quantidade: 1, valor_unitario: 0 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof ItemRow, value: string | number) => {
    const updated = [...items];
    (updated[i] as any)[field] = value;
    setItems(updated);
  };

  const totalPecas = items.reduce((sum, it) => sum + (it.quantidade * it.valor_unitario), 0);
  const totalGeral = (parseFloat(maoDeObra) || 0) + totalPecas;

  const filteredClients = clients.filter(c =>
    c.nome_completo.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.cpf.includes(clientSearch)
  );

  const handleSave = async () => {
    if (!clientId) return toast.error('Selecione um cliente');
    if (!reclamacao.trim()) return toast.error('Reclamação é obrigatória');

    setLoading(true);
    const { data: os, error } = await supabase.from('service_orders').insert({
      client_id: clientId,
      vehicle_id: vehicleId || null,
      reclamacao_cliente: reclamacao,
      observacoes: observacoes || null,
      mao_de_obra_valor: parseFloat(maoDeObra) || 0,
      total_pecas: totalPecas,
      total_geral: totalGeral,
    }).select().single();

    if (error || !os) { toast.error('Erro ao criar OS'); setLoading(false); return; }

    // Insert items
    if (items.length > 0) {
      const validItems = items.filter(it => it.descricao.trim());
      if (validItems.length > 0) {
        await supabase.from('service_order_items').insert(
          validItems.map(it => ({
            service_order_id: os.id,
            descricao: it.descricao,
            quantidade: it.quantidade,
            valor_unitario: it.valor_unitario,
          }))
        );
      }
    }

    await supabase.from('audit_logs').insert({
      user_id: user?.id,
      action: 'CREATE_OS',
      entity_type: 'service_order',
      entity_id: os.id,
    });

    toast.success(`OS ${os.os_number} criada!`);
    navigate(`/os/${os.id}`);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Voltar
      </button>

      <Card className="glass-card">
        <CardHeader><CardTitle className="font-heading">Nova Ordem de Serviço</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {/* Client Selection */}
          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Input placeholder="Buscar cliente..." value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
            {clientSearch && !clientId && (
              <div className="border rounded-lg max-h-40 overflow-y-auto">
                {filteredClients.map(c => (
                  <button key={c.id} className="w-full text-left px-3 py-2 hover:bg-muted text-sm" onClick={() => { setClientId(c.id); setClientSearch(c.nome_completo); }}>
                    {c.nome_completo} — {c.cpf}
                  </button>
                ))}
                {filteredClients.length === 0 && <p className="text-xs text-muted-foreground p-3">Nenhum cliente encontrado</p>}
              </div>
            )}
            {clientId && (
              <button className="text-xs text-accent underline" onClick={() => { setClientId(''); setClientSearch(''); }}>Trocar cliente</button>
            )}
          </div>

          {/* Vehicle */}
          {vehicles.length > 0 && (
            <div className="space-y-2">
              <Label>Veículo</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue placeholder="Selecione o veículo" /></SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.placa} - {v.marca} {v.modelo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Complaint */}
          <div className="space-y-2">
            <Label>Reclamação do Cliente *</Label>
            <Textarea value={reclamacao} onChange={e => setReclamacao(e.target.value)} placeholder="Descreva o problema relatado..." rows={3} />
          </div>
          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Observações internas..." rows={2} />
          </div>

          {/* Labor */}
          <div className="space-y-2">
            <Label>Mão de Obra (R$)</Label>
            <Input type="number" step="0.01" value={maoDeObra} onChange={e => setMaoDeObra(e.target.value)} placeholder="0,00" />
          </div>

          {/* Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Peças / Itens</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="h-4 w-4 mr-1" />Adicionar</Button>
            </div>
            {items.map((item, i) => (
              <div key={i} className="flex gap-2 items-end">
                <div className="flex-1 space-y-1">
                  <Input placeholder="Descrição" value={item.descricao} onChange={e => updateItem(i, 'descricao', e.target.value)} />
                </div>
                <div className="w-16 space-y-1">
                  <Input type="number" placeholder="Qtd" value={item.quantidade} onChange={e => updateItem(i, 'quantidade', parseFloat(e.target.value) || 0)} />
                </div>
                <div className="w-24 space-y-1">
                  <Input type="number" step="0.01" placeholder="Valor" value={item.valor_unitario} onChange={e => updateItem(i, 'valor_unitario', parseFloat(e.target.value) || 0)} />
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeItem(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t pt-4 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Mão de Obra:</span><span>R$ {(parseFloat(maoDeObra) || 0).toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Peças:</span><span>R$ {totalPecas.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold text-base"><span>Total:</span><span>R$ {totalGeral.toFixed(2)}</span></div>
          </div>

          <Button onClick={handleSave} disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            Criar OS
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
