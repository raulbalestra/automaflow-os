import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { validateCPF, formatCPF, formatPhone, formatCEP, validateCEP, lookupCEP } from '@/lib/validators';
import { useAuth } from '@/contexts/AuthContext';

export default function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!id;

  const [form, setForm] = useState({
    nome_completo: '', cpf: '', telefone: '', email: '', cep: '',
    rua: '', numero: '', bairro: '', cidade: '', estado: '',
  });
  const [loading, setLoading] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);

  useEffect(() => {
    if (isEdit) loadClient();
  }, [id]);

  const loadClient = async () => {
    const { data } = await supabase.from('clients').select('*').eq('id', id!).single();
    if (data) setForm({
      nome_completo: data.nome_completo,
      cpf: data.cpf,
      telefone: data.telefone,
      email: data.email || '',
      cep: data.cep,
      rua: data.rua || '',
      numero: data.numero || '',
      bairro: data.bairro || '',
      cidade: data.cidade || '',
      estado: data.estado || '',
    });
  };

  const set = (field: string, value: string) => setForm(f => ({ ...f, [field]: value }));

  const handleCepBlur = async () => {
    if (!validateCEP(form.cep)) return;
    setLoadingCep(true);
    const addr = await lookupCEP(form.cep);
    if (addr) setForm(f => ({ ...f, ...addr }));
    setLoadingCep(false);
  };

  const handleSave = async () => {
    if (!form.nome_completo.trim()) return toast.error('Nome é obrigatório');
    if (!validateCPF(form.cpf)) return toast.error('CPF inválido');
    if (!form.telefone.trim()) return toast.error('Telefone é obrigatório');
    if (!validateCEP(form.cep)) return toast.error('CEP inválido');
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return toast.error('E-mail inválido');

    setLoading(true);
    const payload = { ...form, email: form.email || null };

    if (isEdit) {
      const { error } = await supabase.from('clients').update(payload).eq('id', id!);
      if (error) { toast.error('Erro ao atualizar'); setLoading(false); return; }
      await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'UPDATE_CLIENT', entity_type: 'client', entity_id: id });
      toast.success('Cliente atualizado!');
    } else {
      const { data, error } = await supabase.from('clients').insert(payload).select().single();
      if (error) {
        if (error.code === '23505') toast.error('CPF já cadastrado');
        else toast.error('Erro ao cadastrar');
        setLoading(false);
        return;
      }
      await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'CREATE_CLIENT', entity_type: 'client', entity_id: data.id });
      toast.success('Cliente cadastrado!');
      navigate(`/clientes/${data.id}`);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Voltar
      </button>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="font-heading">{isEdit ? 'Editar Cliente' : 'Novo Cliente'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nome Completo *</Label>
            <Input value={form.nome_completo} onChange={e => set('nome_completo', e.target.value)} placeholder="Nome do cliente" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>CPF *</Label>
              <Input value={form.cpf} onChange={e => set('cpf', formatCPF(e.target.value))} placeholder="000.000.000-00" maxLength={14} />
            </div>
            <div className="space-y-2">
              <Label>Telefone *</Label>
              <Input value={form.telefone} onChange={e => set('telefone', formatPhone(e.target.value))} placeholder="(00) 00000-0000" maxLength={15} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>E-mail</Label>
            <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@exemplo.com" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>CEP *</Label>
              <Input value={form.cep} onChange={e => set('cep', formatCEP(e.target.value))} onBlur={handleCepBlur} placeholder="00000-000" maxLength={9} />
              {loadingCep && <p className="text-xs text-muted-foreground">Buscando endereço...</p>}
            </div>
            <div className="space-y-2">
              <Label>Número</Label>
              <Input value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="Nº" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Rua</Label>
            <Input value={form.rua} onChange={e => set('rua', e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Bairro</Label>
              <Input value={form.bairro} onChange={e => set('bairro', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Input value={form.cidade} onChange={e => set('cidade', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Estado</Label>
              <Input value={form.estado} onChange={e => set('estado', e.target.value)} maxLength={2} />
            </div>
          </div>
          <Button onClick={handleSave} disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            {isEdit ? 'Salvar Alterações' : 'Cadastrar Cliente'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
