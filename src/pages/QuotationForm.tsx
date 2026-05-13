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

interface ItemRow { descricao: string; quantidade: number; valor_unitario: number; }

export default function QuotationForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clientId, setClientId] = useState(searchParams.get('client_id') || '');
  const [vehicleId, setVehicleId] = useState(searchParams.get('vehicle_id') || '');
  const [clientSearch, setClientSearch] = useState('');
  const [reclamacao, setReclamacao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [maoDeObra, setMaoDeObra] = useState('');
  const [desconto, setDesconto] = useState('');
  const [validadeDias, setValidadeDias] = useState('7');
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from('clients').select('*').order('nome_completo').then(({ data }) => {
      setClients(data || []);
      if (clientId) {
        const c = (data || []).find(c => c.id === clientId);
        if (c) setClientSearch(c.nome_completo);
      }
    });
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
    const updated = [...items]; (updated[i] as any)[field] = value; setItems(updated);
  };

  const totalPecas = items.reduce((s, it) => s + it.quantidade * it.valor_unitario, 0);
  const totalBruto = (parseFloat(maoDeObra) || 0) + totalPecas;
  const totalGeral = Math.max(0, totalBruto - (parseFloat(desconto) || 0));

  const filteredClients = clients.filter(c =>
    c.nome_completo.toLowerCase().includes(clientSearch.toLowerCase()) || c.cpf.includes(clientSearch)
  );

  const handleSave = async () => {
    if (!clientId) return toast.error('Selecione um cliente');
    if (!reclamacao.trim()) return toast.error('Descreva o que o cliente precisa');
    setLoading(true);

    const { data: q, error } = await (supabase.from('quotations' as any) as any).insert({
      client_id: clientId,
      vehicle_id: vehicleId || null,
      reclamacao,
      observacoes: observacoes || null,
      mao_de_obra_valor: parseFloat(maoDeObra) || 0,
      desconto: parseFloat(desconto) || 0,
      total_pecas: totalPecas,
      total_geral: totalGeral,
      validade_dias: parseInt(validadeDias) || 7,
    }).select().single();

    if (error || !q) { toast.error('Erro ao criar orçamento: ' + error?.message); setLoading(false); return; }

    if (items.length > 0) {
      const valid = items.filter(it => it.descricao.trim());
      if (valid.length > 0) {
        await (supabase.from('quotation_items' as any) as any).insert(
          valid.map(it => ({ quotation_id: q.id, descricao: it.descricao, quantidade: it.quantidade, valor_unitario: it.valor_unitario }))
        );
      }
    }

    await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'CREATE_QUOTE', entity_type: 'quotation', entity_id: q.id });
    toast.success(`Orçamento ${q.quote_number} criado!`);
    navigate(`/orcamentos/${q.id}`);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Voltar
      </button>

      <Card className="glass-card">
        <CardHeader><CardTitle className="font-heading">Novo Orçamento</CardTitle></CardHeader>
        <CardContent className="space-y-4">

          {/* Cliente */}
          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Input placeholder="Buscar cliente..." value={clientSearch} onChange={e => { setClientSearch(e.target.value); if (clientId) setClientId(''); }} />
            {clientSearch && !clientId && (
              <div className="border rounded-lg max-h-40 overflow-y-auto bg-card">
                {filteredClients.map(c => (
                  <button key={c.id} className="w-full text-left px-3 py-2 hover:bg-muted text-sm border-b last:border-0" onClick={() => { setClientId(c.id); setClientSearch(c.nome_completo); }}>
                    <span className="font-medium">{c.nome_completo}</span>
                    <span className="text-muted-foreground text-xs ml-2">{c.cpf}</span>
                  </button>
                ))}
                {filteredClients.length === 0 && <p className="text-xs text-muted-foreground p-3">Nenhum cliente encontrado</p>}
              </div>
            )}
            {clientId && <button className="text-xs text-accent underline" onClick={() => { setClientId(''); setClientSearch(''); }}>Trocar cliente</button>}
          </div>

          {/* Veículo */}
          {vehicles.length > 0 && (
            <div className="space-y-2">
              <Label>Veículo</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue placeholder="Selecionar veículo" /></SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.placa} — {v.marca} {v.modelo}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Solicitação */}
          <div className="space-y-2">
            <Label>Solicitação do Cliente *</Label>
            <Textarea value={reclamacao} onChange={e => setReclamacao(e.target.value)} placeholder="O que o cliente precisa? Ex: Troca de freios, revisão completa..." rows={3} />
          </div>

          {/* Observações */}
          <div className="space-y-2">
            <Label>Observações internas</Label>
            <Textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Notas para a equipe..." rows={2} />
          </div>

          {/* Mão de obra + validade */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Mão de Obra (R$)</Label>
              <Input type="number" step="0.01" value={maoDeObra} onChange={e => setMaoDeObra(e.target.value)} placeholder="0,00" />
            </div>
            <div className="space-y-2">
              <Label>Validade (dias)</Label>
              <Input type="number" value={validadeDias} onChange={e => setValidadeDias(e.target.value)} placeholder="7" min="1" />
            </div>
          </div>

          {/* Itens/Peças */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Peças / Serviços</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="h-4 w-4 mr-1" />Adicionar</Button>
            </div>
            {items.map((item, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Input className="flex-1" placeholder="Descrição" value={item.descricao} onChange={e => updateItem(i, 'descricao', e.target.value)} />
                <Input className="w-16" type="number" placeholder="Qtd" value={item.quantidade} onChange={e => updateItem(i, 'quantidade', parseFloat(e.target.value) || 0)} />
                <Input className="w-24" type="number" step="0.01" placeholder="R$" value={item.valor_unitario} onChange={e => updateItem(i, 'valor_unitario', parseFloat(e.target.value) || 0)} />
                <Button variant="ghost" size="icon" onClick={() => removeItem(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </div>

          {/* Desconto */}
          <div className="space-y-2">
            <Label>Desconto (R$)</Label>
            <Input type="number" step="0.01" value={desconto} onChange={e => setDesconto(e.target.value)} placeholder="0,00" />
          </div>

          {/* Totals */}
          <div className="border-t pt-4 space-y-1 text-sm bg-muted/30 rounded-lg p-3">
            <div className="flex justify-between"><span className="text-muted-foreground">Mão de Obra:</span><span>R$ {(parseFloat(maoDeObra) || 0).toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Peças:</span><span>R$ {totalPecas.toFixed(2)}</span></div>
            {parseFloat(desconto) > 0 && <div className="flex justify-between text-red-500"><span>Desconto:</span><span>- R$ {(parseFloat(desconto) || 0).toFixed(2)}</span></div>}
            <div className="flex justify-between font-bold text-base border-t pt-1 mt-1"><span>Total:</span><span>R$ {totalGeral.toFixed(2)}</span></div>
          </div>

          <Button onClick={handleSave} disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            Salvar Orçamento
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
