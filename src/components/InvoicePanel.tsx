import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Receipt, FileDown, XCircle, AlertTriangle } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { getInvoiceProvider, InvoicePayload } from '@/lib/invoice-provider';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { generateDanfePdf } from '@/lib/pdf-generator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

interface Props {
  serviceOrderId: string;
  os: any;
  items: any[];
  onRefresh: () => void;
}

export default function InvoicePanel({ serviceOrderId, os, items, onRefresh }: Props) {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => { loadInvoice(); }, [serviceOrderId]);

  const loadInvoice = async () => {
    const { data } = await supabase.from('invoices').select('*').eq('service_order_id', serviceOrderId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    setInvoice(data);
    setLoading(false);
  };

  const canIssue = ['READY', 'DELIVERED'].includes(os.status);

  const handleIssue = async () => {
    setIssuing(true);
    const provider = getInvoiceProvider('MOCK');
    const payload: InvoicePayload = {
      os_number: os.os_number,
      client: {
        nome: os.clients?.nome_completo || '',
        cpf: os.clients?.cpf || '',
        email: os.clients?.email || undefined,
        endereco: os.clients?.rua ? `${os.clients.rua}, ${os.clients.numero || 'S/N'} - ${os.clients.bairro}, ${os.clients.cidade}/${os.clients.estado}` : undefined,
      },
      items: items.map(it => ({ descricao: it.descricao, quantidade: it.quantidade, valor_unitario: it.valor_unitario, total: it.total_item || 0 })),
      mao_de_obra: os.mao_de_obra_valor || 0,
      total_geral: os.total_geral || 0,
    };
    try {
      const result = await provider.issue(payload);
      const { data: inv, error } = await supabase.from('invoices').insert({
        service_order_id: serviceOrderId,
        access_key: result.access_key,
        status: result.status,
        provider: 'MOCK',
        payload_json: payload as any,
        response_json: result as any,
        issued_at: new Date().toISOString(),
      }).select().single();
      if (error) { toast.error('Erro ao salvar NF-e'); setIssuing(false); return; }
      await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'ISSUE_INVOICE', entity_type: 'invoice', entity_id: inv?.id, meta_json: { access_key: result.access_key } });
      toast.success('Registro gerado!');
      loadInvoice();
    } catch (e: any) { toast.error(e.message || 'Erro ao emitir'); }
    setIssuing(false);
  };

  const handleCancel = async () => {
    if (!invoice || !isAdmin) return;
    setCanceling(true);
    const provider = getInvoiceProvider('MOCK');
    try {
      await provider.cancel(invoice.access_key);
      await supabase.from('invoices').update({ status: 'CANCELED' }).eq('id', invoice.id);
      await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'CANCEL_INVOICE', entity_type: 'invoice', entity_id: invoice.id });
      toast.success('Registro cancelado');
      loadInvoice();
    } catch { toast.error('Erro ao cancelar'); }
    setCanceling(false);
  };

  if (loading) return <p className="text-center py-4 text-muted-foreground">Carregando...</p>;

  return (
    <Card className="glass-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start gap-2 rounded-lg bg-warning/10 border border-warning/30 p-3">
          <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
          <p className="text-xs text-warning leading-relaxed">
            <span className="font-bold">Módulo NF-e em modo SIMULAÇÃO (MOCK).</span>
            {' '}Documentos gerados não possuem validade fiscal. Para emissão real, integre um provedor de NFS-e homologado.
          </p>
        </div>

        {!invoice ? (
          <div className="text-center py-4">
            <Receipt className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground mb-4">Nenhum registro emitido</p>
            {canIssue ? (
              <Button onClick={handleIssue} disabled={issuing} className="bg-accent text-accent-foreground hover:bg-accent/90">
                {issuing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Receipt className="h-4 w-4 mr-2" />}
                Gerar Registro (Simulação)
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">OS precisa estar Pronta ou Entregue</p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-semibold">Registro #{invoice.invoice_number}</h3>
              <StatusBadge status={invoice.status} />
            </div>
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">Série:</span> {invoice.series}</p>
              <p><span className="text-muted-foreground">Chave:</span> <span className="font-mono text-xs break-all">{invoice.access_key}</span></p>
              <p><span className="text-muted-foreground">Emissão:</span> {invoice.issued_at ? new Date(invoice.issued_at).toLocaleString('pt-BR') : '-'}</p>
              <p><span className="text-muted-foreground">Provider:</span> {invoice.provider}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => generateDanfePdf(invoice, os)}>
                <FileDown className="h-4 w-4 mr-1" />PDF (Simulação)
              </Button>
              {invoice.status === 'ISSUED' && isAdmin && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-destructive" disabled={canceling}>
                      {canceling ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <XCircle className="h-4 w-4 mr-1" />}
                      Cancelar Registro
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancelar registro?</AlertDialogTitle>
                      <AlertDialogDescription>Esta ação será registrada no log de auditoria e não pode ser desfeita.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Não</AlertDialogCancel>
                      <AlertDialogAction onClick={handleCancel}>Sim, cancelar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
