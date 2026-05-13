import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, FileDown, Loader2, Pencil, Plus, Save, Trash2, X, MessageCircle } from 'lucide-react';

function openWhatsApp(phone: string, name: string, message: string) {
  const cleaned = phone.replace(/\D/g, '');
  window.open(`https://wa.me/55${cleaned}?text=${encodeURIComponent(message)}`, '_blank');
}
import StatusBadge from '@/components/StatusBadge';
import ChecklistPanel from '@/components/ChecklistPanel';
import InvoicePanel from '@/components/InvoicePanel';
import PaymentPanel from '@/components/PaymentPanel';
import MechanicsPanel from '@/components/MechanicsPanel';
import { formatCurrency } from '@/lib/validators';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { generateOSPdf } from '@/lib/pdf-generator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

interface EditItem {
  id?: string;
  descricao: string;
  quantidade: number;
  valor_unitario: number;
  _delete?: boolean;
}

export default function ServiceOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [os, setOs] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [payment, setPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pendingDelivery, setPendingDelivery] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit mode state
  const [editing, setEditing] = useState(false);
  const [editItems, setEditItems] = useState<EditItem[]>([]);
  const [editMaoDeObra, setEditMaoDeObra] = useState('');
  const [saving, setSaving] = useState(false);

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

  const startEditing = () => {
    setEditItems(items.map(it => ({ id: it.id, descricao: it.descricao, quantidade: it.quantidade, valor_unitario: it.valor_unitario })));
    setEditMaoDeObra(String(os.mao_de_obra_valor || 0));
    setEditing(true);
  };

  const cancelEditing = () => { setEditing(false); };

  const addEditItem = () => setEditItems([...editItems, { descricao: '', quantidade: 1, valor_unitario: 0 }]);

  const removeEditItem = (i: number) => {
    const item = editItems[i];
    if (item.id) {
      const updated = [...editItems];
      updated[i] = { ...item, _delete: true };
      setEditItems(updated);
    } else {
      setEditItems(editItems.filter((_, idx) => idx !== i));
    }
  };

  const updateEditItem = (i: number, field: string, value: string | number) => {
    const updated = [...editItems];
    (updated[i] as any)[field] = value;
    setEditItems(updated);
  };

  const saveEdits = async () => {
    setSaving(true);
    try {
      const toDelete = editItems.filter(it => it._delete && it.id);
      const toUpdate = editItems.filter(it => it.id && !it._delete);
      const toInsert = editItems.filter(it => !it.id && !it._delete && it.descricao.trim());

      // Delete removed items
      for (const item of toDelete) {
        await supabase.from('service_order_items').delete().eq('id', item.id!);
      }

      // Update existing items
      for (const item of toUpdate) {
        const totalItem = item.quantidade * item.valor_unitario;
        await supabase.from('service_order_items').update({
          descricao: item.descricao,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
          total_item: totalItem,
        }).eq('id', item.id!);
      }

      // Insert new items
      if (toInsert.length > 0) {
        await supabase.from('service_order_items').insert(
          toInsert.map(it => ({
            service_order_id: id!,
            descricao: it.descricao,
            quantidade: it.quantidade,
            valor_unitario: it.valor_unitario,
            total_item: it.quantidade * it.valor_unitario,
          }))
        );
      }

      // Recalculate totals
      const activeItems = editItems.filter(it => !it._delete && it.descricao.trim());
      const totalPecas = activeItems.reduce((sum, it) => sum + (it.quantidade * it.valor_unitario), 0);
      const maoDeObraVal = parseFloat(editMaoDeObra) || 0;
      const totalGeral = maoDeObraVal + totalPecas;

      await supabase.from('service_orders').update({
        mao_de_obra_valor: maoDeObraVal,
        total_pecas: totalPecas,
        total_geral: totalGeral,
      }).eq('id', id!);

      await supabase.from('audit_logs').insert({
        user_id: user?.id,
        action: 'EDIT_OS_ITEMS',
        entity_type: 'service_order',
        entity_id: id,
      });

      toast.success('OS atualizada com sucesso!');
      setEditing(false);
      await load();
    } catch {
      toast.error('Erro ao salvar alterações');
    }
    setSaving(false);
  };

  const handleDeleteOS = async () => {
    setDeleting(true);
    try {
      // Delete related data first
      await supabase.from('service_order_items').delete().eq('service_order_id', id!);
      await supabase.from('service_order_payments').delete().eq('service_order_id', id!);
      // Delete checklists and their children
      const checklistIds = checklists.map(c => c.id);
      if (checklistIds.length > 0) {
        await supabase.from('checklist_items').delete().in('checklist_id', checklistIds);
        await supabase.from('checklist_photos').delete().in('checklist_id', checklistIds);
        await supabase.from('checklists').delete().eq('service_order_id', id!);
      }
      await supabase.from('invoices').delete().eq('service_order_id', id!);
      await supabase.from('service_orders').delete().eq('id', id!);

      await supabase.from('audit_logs').insert({
        user_id: user?.id,
        action: 'DELETE_OS',
        entity_type: 'service_order',
        entity_id: id,
        meta_json: { os_number: os.os_number },
      });

      toast.success('OS excluída com sucesso');
      navigate('/os');
    } catch {
      toast.error('Erro ao excluir OS');
    }
    setDeleting(false);
  };

  const updateStatus = async (newStatus: string) => {
    if (newStatus === 'DELIVERED') {
      const exitChecklist = checklists.find(c => c.type === 'EXIT');
      if (!exitChecklist?.completed) {
        toast.error('Complete o checklist de saída antes de entregar');
        return;
      }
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

  const statusFlow: Record<string, { next: string; label: string; variant?: string }[]> = {
    DRAFT:        [{ next: 'IN_PROGRESS',  label: 'Iniciar Serviço' }],
    IN_PROGRESS:  [
      { next: 'WAITING_PART', label: '⏳ Aguardando Peça', variant: 'outline' },
      { next: 'READY',        label: '✓ Marcar como Pronta' },
    ],
    WAITING_PART: [{ next: 'IN_PROGRESS',  label: '↩ Retomar Serviço' }],
    READY:        [{ next: 'DELIVERED',    label: '🚗 Entregar ao Cliente' }],
  };
  const availableActions = statusFlow[os.status] || [];

  const paymentBadge = payment
    ? payment.status === 'PAID'
      ? `Pago (${payment.method === 'PIX' ? 'Pix' : 'Cartão'})`
      : 'Pendente'
    : null;

  const canEdit = os.status !== 'CANCELED';
  const canDelete = os.status !== 'CANCELED';

  const visibleEditItems = editItems.filter(it => !it._delete);
  const editTotalPecas = visibleEditItems.reduce((sum, it) => sum + (it.quantidade * it.valor_unitario), 0);
  const editTotalGeral = (parseFloat(editMaoDeObra) || 0) + editTotalPecas;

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
          {canDelete && isAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-1" />Excluir
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir OS {os.os_number}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação excluirá permanentemente a OS e todos os dados relacionados (itens, checklists, pagamentos, NF-e). Não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteOS} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    {deleting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                    Sim, excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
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
          {/* WhatsApp quick actions */}
          {(os.status === 'READY' || os.status === 'DELIVERED') && os.clients?.telefone && (
            <div className="mt-3">
              <Button
                variant="outline"
                size="sm"
                className="border-green-500 text-green-600 hover:bg-green-50"
                onClick={() => {
                  const veiculo = os.vehicles ? `${os.vehicles.placa} - ${os.vehicles.marca || ''} ${os.vehicles.modelo || ''}`.trim() : 'seu veículo';
                  const msg = os.status === 'READY'
                    ? `Olá, ${os.clients.nome_completo}! Seu veículo ${veiculo} referente à OS ${os.os_number} está pronto para retirada. Valor total: R$ ${Number(os.total_geral || 0).toFixed(2)}. Att, AutoFlowOS`
                    : `Olá, ${os.clients.nome_completo}! Tudo certo com o ${veiculo}? Qualquer dúvida estamos à disposição. — AutoFlowOS`;
                  openWhatsApp(os.clients.telefone, os.clients.nome_completo, msg);
                }}
              >
                <MessageCircle className="h-4 w-4 mr-1" />
                {os.status === 'READY' ? 'Avisar que está pronto' : 'Pós-venda'}
              </Button>
            </div>
          )}

          <div className="flex gap-2 mt-4">
            {availableActions.map(action => (
              <Button
                key={action.next}
                onClick={() => updateStatus(action.next)}
                variant={action.variant === 'outline' ? 'outline' : 'default'}
                className={action.variant !== 'outline' ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''}
                size="sm"
              >
                {action.label}
              </Button>
            ))}
            {os.status !== 'CANCELED' && os.status !== 'DELIVERED' && isAdmin && (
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
        <TabsList className="w-full grid grid-cols-6">
          <TabsTrigger value="items">Itens</TabsTrigger>
          <TabsTrigger value="mechanics">Mecân.</TabsTrigger>
          <TabsTrigger value="entry">Entrada</TabsTrigger>
          <TabsTrigger value="exit">Saída</TabsTrigger>
          <TabsTrigger value="payment">Pagto</TabsTrigger>
          <TabsTrigger value="nfe">Faturam.</TabsTrigger>
        </TabsList>

        <TabsContent value="items">
          <Card className="glass-card">
            <CardContent className="p-4">
              {!editing ? (
                <>
                  {canEdit && (
                    <div className="flex justify-end mb-3">
                      <Button variant="outline" size="sm" onClick={startEditing}>
                        <Pencil className="h-4 w-4 mr-1" />Editar Itens
                      </Button>
                    </div>
                  )}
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
                </>
              ) : (
                <>
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Peças / Itens</span>
                      <Button type="button" variant="outline" size="sm" onClick={addEditItem}>
                        <Plus className="h-4 w-4 mr-1" />Adicionar
                      </Button>
                    </div>
                    {editItems.map((item, i) => {
                      if (item._delete) return null;
                      return (
                        <div key={item.id || `new-${i}`} className="flex gap-2 items-end">
                          <div className="flex-1">
                            <Input placeholder="Descrição" value={item.descricao} onChange={e => updateEditItem(i, 'descricao', e.target.value)} />
                          </div>
                          <div className="w-16">
                            <Input type="number" placeholder="Qtd" value={item.quantidade} onChange={e => updateEditItem(i, 'quantidade', parseFloat(e.target.value) || 0)} />
                          </div>
                          <div className="w-24">
                            <Input type="number" step="0.01" placeholder="Valor" value={item.valor_unitario} onChange={e => updateEditItem(i, 'valor_unitario', parseFloat(e.target.value) || 0)} />
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => removeEditItem(i)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 mb-4">
                    <label className="text-sm font-medium">Mão de Obra (R$)</label>
                    <Input type="number" step="0.01" value={editMaoDeObra} onChange={e => setEditMaoDeObra(e.target.value)} />
                  </div>

                  <div className="border-t pt-3 space-y-1 text-sm mb-4">
                    <div className="flex justify-between"><span className="text-muted-foreground">Mão de Obra:</span><span>{formatCurrency(parseFloat(editMaoDeObra) || 0)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Peças:</span><span>{formatCurrency(editTotalPecas)}</span></div>
                    <div className="flex justify-between font-bold text-base"><span>Total:</span><span>{formatCurrency(editTotalGeral)}</span></div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={saveEdits} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90" size="sm">
                      {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}Salvar
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEditing} disabled={saving}>
                      <X className="h-4 w-4 mr-1" />Cancelar
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mechanics">
          <MechanicsPanel serviceOrderId={id!} readOnly={os.status === 'CANCELED'} />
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
