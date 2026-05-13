import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

const COMBUSTIVEIS = ['Gasolina', 'Etanol', 'Flex', 'Diesel', 'GNV', 'Elétrico', 'Híbrido'];

export default function VehicleForm() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    placa: '', marca: '', modelo: '', ano: '', cor: '',
    km_atual: '', combustivel: '', chassi: '', observacoes: '',
    proxima_revisao_km: '',
  });
  const [loading, setLoading] = useState(false);

  const set = (f: string, v: string) => setForm(prev => ({ ...prev, [f]: v }));

  const handleSave = async () => {
    if (!form.placa.trim()) return toast.error('Placa é obrigatória');
    setLoading(true);
    const { error } = await supabase.from('vehicles').insert({
      client_id: clientId!,
      placa: form.placa.toUpperCase().replace(/[^A-Z0-9]/g, ''),
      marca: form.marca || null,
      modelo: form.modelo || null,
      ano: form.ano || null,
      cor: form.cor || null,
      km_atual: form.km_atual ? parseInt(form.km_atual) : null,
      combustivel: form.combustivel || null,
      chassi: form.chassi || null,
      observacoes: form.observacoes || null,
      proxima_revisao_km: form.proxima_revisao_km ? parseInt(form.proxima_revisao_km) : null,
    } as any);
    if (error) { toast.error('Erro ao cadastrar veículo: ' + error.message); setLoading(false); return; }
    toast.success('Veículo cadastrado!');
    navigate(`/clientes/${clientId}`);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Voltar
      </button>

      <Card className="glass-card">
        <CardHeader><CardTitle className="font-heading">Novo Veículo</CardTitle></CardHeader>
        <CardContent className="space-y-4">

          {/* Placa + Marca */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Placa *</Label>
              <Input
                value={form.placa}
                onChange={e => set('placa', e.target.value.toUpperCase())}
                placeholder="ABC1D23"
                maxLength={8}
                className="font-mono text-lg tracking-widest"
              />
            </div>
            <div className="space-y-2">
              <Label>Marca</Label>
              <Input value={form.marca} onChange={e => set('marca', e.target.value)} placeholder="Ex: Volkswagen" />
            </div>
          </div>

          {/* Modelo + Ano */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Modelo</Label>
              <Input value={form.modelo} onChange={e => set('modelo', e.target.value)} placeholder="Ex: Gol" />
            </div>
            <div className="space-y-2">
              <Label>Ano</Label>
              <Input value={form.ano} onChange={e => set('ano', e.target.value)} placeholder="Ex: 2020" maxLength={4} />
            </div>
          </div>

          {/* Cor + Combustível */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cor</Label>
              <Input value={form.cor} onChange={e => set('cor', e.target.value)} placeholder="Ex: Prata" />
            </div>
            <div className="space-y-2">
              <Label>Combustível</Label>
              <Select value={form.combustivel} onValueChange={v => set('combustivel', v)}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  {COMBUSTIVEIS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* KM + Próxima revisão */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>KM Atual</Label>
              <Input type="number" value={form.km_atual} onChange={e => set('km_atual', e.target.value)} placeholder="Ex: 85000" />
            </div>
            <div className="space-y-2">
              <Label>Próxima revisão (KM)</Label>
              <Input type="number" value={form.proxima_revisao_km} onChange={e => set('proxima_revisao_km', e.target.value)} placeholder="Ex: 90000" />
            </div>
          </div>

          {/* Chassi */}
          <div className="space-y-2">
            <Label>Chassi (opcional)</Label>
            <Input value={form.chassi} onChange={e => set('chassi', e.target.value.toUpperCase())} placeholder="17 caracteres" maxLength={17} className="font-mono" />
          </div>

          {/* Observações */}
          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea
              value={form.observacoes}
              onChange={e => set('observacoes', e.target.value)}
              placeholder="Ex: Bateria fraca, amortecedor trocado em 2023..."
              rows={2}
            />
          </div>

          <Button onClick={handleSave} disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            Cadastrar Veículo
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
