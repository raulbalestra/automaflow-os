import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Loader2, CreditCard, Wallet, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Props {
  serviceOrderId: string;
  totalGeral: number;
  onRefresh: () => void;
}

const CARD_BRANDS = ['Visa', 'Mastercard', 'Elo', 'Amex', 'Hipercard', 'Outros'];
const INSTALLMENT_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function PaymentPanel({ serviceOrderId, totalGeral, onRefresh }: Props) {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [payment, setPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [method, setMethod] = useState<string>('PIX');
  const [amount, setAmount] = useState<string>('');
  const [status, setStatus] = useState<string>('PENDING');
  const [cardBrand, setCardBrand] = useState<string>('');
  const [installments, setInstallments] = useState<string>('1');
  const [pixReference, setPixReference] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => { loadPayment(); }, [serviceOrderId]);

  const loadPayment = async () => {
    const { data } = await supabase
      .from('service_order_payments')
      .select('*')
      .eq('service_order_id', serviceOrderId)
      .maybeSingle();

    if (data) {
      setPayment(data);
      setMethod(data.method);
      setAmount(String(data.amount));
      setStatus(data.status);
      setCardBrand(data.card_brand || '');
      setInstallments(String(data.installments || 1));
      setPixReference(data.pix_reference || '');
      setNotes(data.notes || '');
    } else {
      setAmount(String(totalGeral || 0));
    }
    setLoading(false);
  };

  // Pagamento PAGO só pode ser editado por admin
  const isLocked = payment?.status === 'PAID' && !isAdmin;

  const validate = (): string | null => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return 'Valor deve ser maior que zero';
    if (!method) return 'Selecione o método de pagamento';
    if (method === 'CARD') {
      if (!cardBrand) return 'Selecione a bandeira do cartão';
      if (!installments || parseInt(installments) < 1) return 'Parcelas inválidas';
    }
    return null;
  };

  const handleSave = async () => {
    if (isLocked) { toast.error('Pagamento já confirmado. Apenas o administrador pode alterá-lo.'); return; }
    const err = validate();
    if (err) { toast.error(err); return; }

    setSaving(true);
    const paidAt = status === 'PAID'
      ? (payment?.paid_at || new Date().toISOString())
      : null;

    const payload = {
      service_order_id: serviceOrderId,
      method,
      amount: parseFloat(amount),
      status,
      card_brand: method === 'CARD' ? cardBrand : null,
      installments: method === 'CARD' ? parseInt(installments) : null,
      pix_reference: method === 'PIX' ? (pixReference || null) : null,
      notes: notes || null,
      paid_at: paidAt,
    };

    let error;
    if (payment) {
      ({ error } = await supabase.from('service_order_payments').update(payload).eq('id', payment.id));
    } else {
      ({ error } = await supabase.from('service_order_payments').insert(payload));
    }

    if (error) { toast.error('Erro ao salvar pagamento'); setSaving(false); return; }

    await supabase.from('audit_logs').insert({
      user_id: user?.id,
      action: payment ? 'UPDATE_PAYMENT' : 'CREATE_PAYMENT',
      entity_type: 'service_order_payment',
      entity_id: serviceOrderId,
      meta_json: { method, status, amount: parseFloat(amount) },
    });

    toast.success('Pagamento salvo!');
    await loadPayment();
    onRefresh();
    setSaving(false);
  };

  if (loading) return <p className="text-center py-4 text-muted-foreground">Carregando...</p>;

  return (
    <Card className="glass-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-accent" />
          <h3 className="font-heading font-semibold">Pagamento</h3>
          {payment && (
            <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
              payment.status === 'PAID' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
            }`}>
              {payment.status === 'PAID' ? 'Pago' : 'Pendente'}
            </span>
          )}
          {isLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
        </div>

        {isLocked && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
            Pagamento confirmado e bloqueado. Apenas o administrador pode alterar registros já pagos.
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-sm">Método</Label>
          <Select value={method} onValueChange={setMethod} disabled={isLocked}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PIX">Pix</SelectItem>
              <SelectItem value="CARD">Cartão</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">Valor (R$)</Label>
          <Input type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" disabled={isLocked} />
        </div>

        {method === 'CARD' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm">Bandeira</Label>
              <Select value={cardBrand} onValueChange={setCardBrand} disabled={isLocked}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{CARD_BRANDS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Parcelas</Label>
              <Select value={installments} onValueChange={setInstallments} disabled={isLocked}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{INSTALLMENT_OPTIONS.map(n => <SelectItem key={n} value={String(n)}>{n}x</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        )}

        {method === 'PIX' && (
          <div className="space-y-1.5">
            <Label className="text-sm">Referência / TxID (opcional)</Label>
            <Input value={pixReference} onChange={e => setPixReference(e.target.value)} placeholder="Ex: TxID ou código" disabled={isLocked} />
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-sm">Status do pagamento</Label>
          <Select value={status} onValueChange={setStatus} disabled={isLocked}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PENDING">Pendente</SelectItem>
              <SelectItem value="PAID">Pago</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {payment?.paid_at && status === 'PAID' && (
          <p className="text-xs text-muted-foreground">Pago em: {new Date(payment.paid_at).toLocaleString('pt-BR')}</p>
        )}

        <div className="space-y-1.5">
          <Label className="text-sm">Observações</Label>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Observações sobre o pagamento..." rows={2} disabled={isLocked} />
        </div>

        {!isLocked && (
          <Button onClick={handleSave} disabled={saving} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CreditCard className="h-4 w-4 mr-2" />}
            Salvar Pagamento
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
