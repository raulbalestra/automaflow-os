import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileDown, Loader2, MessageCircle, CheckCircle, XCircle, Send, ArrowRight } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import StatusBadge from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/validators';
import { generateQuotePdf } from '@/lib/pdf-generator';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function QuotationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quote, setQuote] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [showConvertConfirm, setShowConvertConfirm] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const load = useCallback(async () => {
    const [{ data: q }, { data: its }] = await Promise.all([
      (supabase.from('quotations' as any) as any).select('*, clients(*), vehicles(*)').eq('id', id!).single(),
      (supabase.from('quotation_items' as any) as any).select('*').eq('quotation_id', id!).order('created_at'),
    ]);
    setQuote(q);
    setItems(its || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (newStatus: string) => {
    await (supabase.from('quotations' as any) as any).update({ status: newStatus }).eq('id', id!);
    await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'UPDATE_QUOTE_STATUS', entity_type: 'quotation', entity_id: id, meta_json: { new_status: newStatus } });
    toast.success(`Status atualizado para ${newStatus}`);
    load();
  };

  const handleConvertToOS = async () => {
    setConverting(true);
    try {
      // Create OS from quote
      const { data: os, error } = await supabase.from('service_orders').insert({
        client_id: quote.client_id,
        vehicle_id: quote.vehicle_id || null,
        reclamacao_cliente: quote.reclamacao,
        observacoes: quote.observacoes || null,
        mao_de_obra_valor: Number(quote.mao_de_obra_valor) || 0,
        total_pecas: Number(quote.total_pecas) || 0,
        total_geral: Number(quote.total_geral) || 0,
      }).select().single();

      if (error || !os) { toast.error('Erro ao criar OS: ' + error?.message); setConverting(false); return; }

      // Copy items
      if (items.length > 0) {
        await supabase.from('service_order_items').insert(
          items.map(it => ({
            service_order_id: os.id,
            descricao: it.descricao,
            quantidade: Number(it.quantidade),
            valor_unitario: Number(it.valor_unitario),
          }))
        );
      }

      // Update quotation
      await (supabase.from('quotations' as any) as any).update({ status: 'CONVERTED', converted_to_os_id: os.id }).eq('id', id!);
      await supabase.from('audit_logs').insert({ user_id: user?.id, action: 'CONVERT_QUOTE_TO_OS', entity_type: 'quotation', entity_id: id, meta_json: { os_id: os.id, os_number: os.os_number } });

      toast.success(`OS ${os.os_number} criada com sucesso!`);
      navigate(`/os/${os.id}`);
    } catch (e) {
      toast.error('Erro ao converter orçamento em OS');
    }
    setConverting(false);
    setShowConvertConfirm(false);
  };

  const handleWhatsApp = () => {
    const phone = quote?.clients?.telefone?.replace(/\D/g, '');
    if (!phone) return toast.error('Cliente sem telefone cadastrado');
    const veiculo = quote?.vehicles ? `${quote.vehicles.placa} - ${quote.vehicles.marca || ''} ${quote.vehicles.modelo || ''}`.trim() : 'seu veículo';
    const msg = `Olá, ${quote.clients.nome_completo}! Seu orçamento ${quote.quote_number} para o ${veiculo} está pronto. Valor total: R$ ${Number(quote.total_geral || 0).toFixed(2)}. Aguardamos sua aprovação. — AutoFlowOS`;
    window.open(`https://wa.me/55${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handlePdf = async () => {
    setPdfLoading(true);
    try { await generateQuotePdf(quote, items); }
    catch { toast.error('Erro ao gerar PDF'); }
    setPdfLoading(false);
  };

  if (loading) return <p className="text-center py-8 text-muted-foreground">Carregando...</p>;
  if (!quote) return <p className="text-center py-8 text-muted-foreground">Orçamento não encontrado</p>;

  const expirationDate = new Date(quote.created_at);
  expirationDate.setDate(expirationDate.getDate() + (quote.validade_dias || 7));
  const isExpired = new Date() > expirationDate && !['APPROVED', 'CONVERTED', 'REJECTED'].includes(quote.status);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/orcamentos')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />Orçamentos
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePdf} disabled={pdfLoading}>
            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4 mr-1" />}PDF
          </Button>
          <Button variant="outline" size="sm" className="border-green-500 text-green-600 hover:bg-green-50" onClick={handleWhatsApp}>
            <MessageCircle className="h-4 w-4 mr-1" />WhatsApp
          </Button>
        </div>
      </div>

      {/* Header card */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-xl font-bold">{quote.quote_number}</h2>
            <StatusBadge status={quote.status} />
          </div>
          <div className="text-sm space-y-1">
            <p><span className="text-muted-foreground">Cliente:</span> {quote.clients?.nome_completo}</p>
            {quote.vehicles && <p><span className="text-muted-foreground">Veículo:</span> <span className="font-mono">{quote.vehicles.placa}</span> — {quote.vehicles.marca} {quote.vehicles.modelo}</p>}
            <p><span className="text-muted-foreground">Solicitação:</span> {quote.reclamacao}</p>
            {quote.observacoes && <p><span className="text-muted-foreground">Obs:</span> {quote.observacoes}</p>}
            <p><span className="text-muted-foreground">Criado em:</span> {new Date(quote.created_at).toLocaleDateString('pt-BR')}</p>
            <p>
              <span className="text-muted-foreground">Válido até:</span>{' '}
              <span className={isExpired ? 'text-destructive font-semibold' : ''}>
                {expirationDate.toLocaleDateString('pt-BR')}
                {isExpired && ' (EXPIRADO)'}
              </span>
            </p>
            {quote.converted_to_os_id && (
              <button
                className="text-xs text-accent underline"
                onClick={() => navigate(`/os/${quote.converted_to_os_id}`)}
              >
                Ver OS gerada →
              </button>
            )}
          </div>

          {/* Status actions */}
          <div className="flex flex-wrap gap-2 mt-4">
            {quote.status === 'DRAFT' && (
              <Button size="sm" variant="outline" onClick={() => updateStatus('SENT')}>
                <Send className="h-4 w-4 mr-1" />Marcar como Enviado
              </Button>
            )}
            {quote.status === 'SENT' && (
              <>
                <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => updateStatus('APPROVED')}>
                  <CheckCircle className="h-4 w-4 mr-1" />Cliente Aprovou
                </Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => updateStatus('REJECTED')}>
                  <XCircle className="h-4 w-4 mr-1" />Cliente Recusou
                </Button>
              </>
            )}
            {quote.status === 'APPROVED' && (
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => setShowConvertConfirm(true)}>
                <ArrowRight className="h-4 w-4 mr-1" />Converter em OS
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-heading">Itens do Orçamento</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhuma peça ou serviço adicionado</p>
          ) : (
            <div className="space-y-2">
              {items.map((it: any) => (
                <div key={it.id} className="flex justify-between text-sm border-b border-border/50 pb-2">
                  <div>
                    <p className="font-medium">{it.descricao}</p>
                    <p className="text-xs text-muted-foreground">{Number(it.quantidade)}x {formatCurrency(Number(it.valor_unitario))}</p>
                  </div>
                  <span className="font-semibold">{formatCurrency(Number(it.total_item || it.quantidade * it.valor_unitario))}</span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t mt-4 pt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Mão de Obra:</span><span>{formatCurrency(Number(quote.mao_de_obra_valor || 0))}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Peças:</span><span>{formatCurrency(Number(quote.total_pecas || 0))}</span></div>
            {Number(quote.desconto) > 0 && (
              <div className="flex justify-between text-red-500"><span>Desconto:</span><span>- {formatCurrency(Number(quote.desconto))}</span></div>
            )}
            <div className="flex justify-between font-bold text-base border-t pt-2 mt-2">
              <span>Total:</span><span>{formatCurrency(Number(quote.total_geral || 0))}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
        ⚠️ Documento comercial sem valor fiscal. Não é Nota Fiscal Eletrônica.
      </p>

      {/* Convert confirm dialog */}
      <AlertDialog open={showConvertConfirm} onOpenChange={setShowConvertConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Converter em Ordem de Serviço?</AlertDialogTitle>
            <AlertDialogDescription>
              Será criada uma nova OS com todos os dados deste orçamento. O orçamento será marcado como "Convertido".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConvertToOS} disabled={converting}>
              {converting && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Sim, criar OS
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
