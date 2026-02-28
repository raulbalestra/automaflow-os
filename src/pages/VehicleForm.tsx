import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function VehicleForm() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ placa: '', marca: '', modelo: '', ano: '', cor: '', km_atual: '' });
  const [loading, setLoading] = useState(false);

  const set = (f: string, v: string) => setForm(prev => ({ ...prev, [f]: v }));

  const handleSave = async () => {
    if (!form.placa.trim()) return toast.error('Placa é obrigatória');
    setLoading(true);
    const { error } = await supabase.from('vehicles').insert({
      client_id: clientId!,
      placa: form.placa.toUpperCase(),
      marca: form.marca || null,
      modelo: form.modelo || null,
      ano: form.ano || null,
      cor: form.cor || null,
      km_atual: form.km_atual ? parseInt(form.km_atual) : null,
    });
    if (error) { toast.error('Erro ao cadastrar veículo'); setLoading(false); return; }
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Placa *</Label><Input value={form.placa} onChange={e => set('placa', e.target.value.toUpperCase())} placeholder="ABC1D23" maxLength={7} /></div>
            <div className="space-y-2"><Label>Marca</Label><Input value={form.marca} onChange={e => set('marca', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Modelo</Label><Input value={form.modelo} onChange={e => set('modelo', e.target.value)} /></div>
            <div className="space-y-2"><Label>Ano</Label><Input value={form.ano} onChange={e => set('ano', e.target.value)} maxLength={4} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Cor</Label><Input value={form.cor} onChange={e => set('cor', e.target.value)} /></div>
            <div className="space-y-2"><Label>Km Atual</Label><Input type="number" value={form.km_atual} onChange={e => set('km_atual', e.target.value)} /></div>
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
