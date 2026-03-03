import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, FileDown, Loader2 } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import ChecklistPanel from '@/components/ChecklistPanel';
import InvoicePanel from '@/components/InvoicePanel';
import PaymentPanel from '@/components/PaymentPanel';
import { formatCurrency } from '@/lib/validators';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { generateOSPdf } from '@/lib/pdf-generator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

export default function ServiceOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [os, setOs] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [payment, setPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pendingDelivery, setPendingDelivery] = useState(false);

  const load = useCallback(async () => {
    const { data: osData } = await supabase
      .from('service_orders')
      .select('*, clients(*), vehicles(*)')
      .eq('id', id!)
      .single();
    const { data: itemsData } = await supabase.from('service_order_items').select('*').eq('service_order_id', id!);
    const { data: checklistData } = await supabase.from('checklists').select('*, checklist_items(*), checklist_photos(*)').eq('service_order_id', id!);
    const { data: paymentData } = await supabase.from('service_order_payments').select('*').eq('service_order_id', id!).maybeSingle();
    setOs(osData);
    setItems(itemsData || []);
    setChecklists(checklistData || []);
    setPayment(paymentData);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (newStatus: string) => {
    if (newStatus === 'DELIVERED') {
      const exitChecklist = checklists.find(c => c.type === 'EXIT');
      if (!exitChecklist?.completed) {
        toast.error('Complete o checklist de saída antes de entregar');
        return;
      }
      // Check payment status - warn but don't block
      if (!payment || payment.status !== 'PAID') {
        setPendingDelivery(true);
        return;
      }
    }
    await doUpdateStatus(newStatus);
  };

  const doUpdateStatus = async (newStatus: string) => {
    await supabase.from('service_orders').update({ status: newStatus }).eq('id', id!);
    await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'UPDATE_OS', entity_type: 'service_order', entity_id: id, meta_json: { new_status: newStatus } });
    toast.success(`Status alterado para ${newStatus}`);
    load();
  };

  const handlePdf = async () => {
    setPdfLoading(true);
    try {
      await generateOSPdf(os, items, checklists, payment);
    } catch { toast.error('Erro ao gerar PDF'); }
    setPdfLoading(false);
  };

  if (loading) return <p className="text-center py-8 text-muted-foreground">Carregando...</p>;
  if (!os) return <p className="text-center py-8 text-muted-foreground">OS não encontrada</p>;

  const statusFlow: Record<string, { next: string; label: string }[]> = {
    DRAFT: [{ next: 'IN_PROGRESS', label: 'Iniciar Serviço' }],
    IN_PROGRESS: [{ next: 'READY', label: 'Marcar como Pronta' }],
    READY: [{ next: 'DELIVERED', label: 'Entregar ao Cliente' }],
  };
  const availableActions = statusFlow[os.status] || [];

  // Payment badge label
  const paymentBadge = payment
    ? payment.status === 'PAID'
      ? `Pago (${payment.method === 'PIX' ? 'Pix' : 'Cartão'})`
      : 'Pendente'
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/os')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />OS
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePdf} disabled={pdfLoading}>
            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4 mr-1" />}PDF
          </Button>
        </div>
      </div>

      {/* Header */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-xl font-bold">{os.os_number}</h2>
            <StatusBadge status={os.status} />
          </div>
          <div className="text-sm space-y-1">
            <p><span className="text-muted-foreground">Cliente:</span> {os.clients?.nome_completo}</p>
            {os.vehicles && <p><span className="text-muted-foreground">Veículo:</span> {os.vehicles.placa} - {os.vehicles.marca} {os.vehicles.modelo}</p>}
            <p><span className="text-muted-foreground">Reclamação:</span> {os.reclamacao_cliente}</p>
            {os.observacoes && <p><span className="text-muted-foreground">Obs:</span> {os.observacoes}</p>}
            {paymentBadge && (
              <p className="flex items-center gap-2">
                <span className="text-muted-foreground">Pagamento:</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  payment.status === 'PAID' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
                }`}>
                  {paymentBadge}
                </span>
              </p>
            )}
          </div>
          <div className="flex gap-2 mt-4">
            {availableActions.map(action => (
              <Button key={action.next} onClick={() => updateStatus(action.next)} className="bg-accent text-accent-foreground hover:bg-accent/90" size="sm">
                {action.label}
              </Button>
            ))}
            {os.status !== 'CANCELED' && os.status !== 'DELIVERED' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="text-destructive">Cancelar OS</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancelar OS?</AlertDialogTitle>
                    <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Não</AlertDialogCancel>
                    <AlertDialogAction onClick={() => doUpdateStatus('CANCELED')}>Sim, cancelar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pending delivery payment warning dialog */}
      <AlertDialog open={pendingDelivery} onOpenChange={setPendingDelivery}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Pagamento pendente</AlertDialogTitle>
            <AlertDialogDescription>
              O pagamento ainda não foi marcado como "Pago". Deseja continuar com a entrega mesmo assim?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar e registrar pagamento</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setPendingDelivery(false); doUpdateStatus('DELIVERED'); }}>
              Continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Tabs defaultValue="items" className="w-full">
        <TabsList className="w-full grid grid-cols-5">
          <TabsTrigger value="items">Itens</TabsTrigger>
          <TabsTrigger value="entry">Entrada</TabsTrigger>
          <TabsTrigger value="exit">Saída</TabsTrigger>
          <TabsTrigger value="payment">Pagto</TabsTrigger>
          <TabsTrigger value="nfe">NF-e</TabsTrigger>
        </TabsList>

        <TabsContent value="items">
          <Card className="glass-card">
            <CardContent className="p-4">
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhuma peça/item adicionado</p>
              ) : (
                <div className="space-y-2">
                  {items.map(item => (
                    <div key={item.id} className="flex justify-between text-sm border-b border-border/50 pb-2">
                      <div>
                        <p className="font-medium">{item.descricao}</p>
                        <p className="text-xs text-muted-foreground">{item.quantidade}x {formatCurrency(item.valor_unitario)}</p>
                      </div>
                      <span className="font-semibold">{formatCurrency(item.total_item || 0)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t mt-4 pt-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Mão de Obra:</span><span>{formatCurrency(os.mao_de_obra_valor || 0)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Peças:</span><span>{formatCurrency(os.total_pecas || 0)}</span></div>
                <div className="flex justify-between font-bold text-base"><span>Total:</span><span>{formatCurrency(os.total_geral || 0)}</span></div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="entry">
          <ChecklistPanel serviceOrderId={id!} type="ENTRY" checklists={checklists} onRefresh={load} />
        </TabsContent>

        <TabsContent value="exit">
          <ChecklistPanel serviceOrderId={id!} type="EXIT" checklists={checklists} onRefresh={load} />
        </TabsContent>

        <TabsContent value="payment">
          <PaymentPanel serviceOrderId={id!} totalGeral={os.total_geral || 0} onRefresh={load} />
        </TabsContent>

        <TabsContent value="nfe">
          <InvoicePanel serviceOrderId={id!} os={os} items={items} onRefresh={load} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
