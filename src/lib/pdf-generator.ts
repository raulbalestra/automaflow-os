import jsPDF from 'jspdf';
import 'jspdf-autotable';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable: { finalY: number };
  }
}

const COMPANY = {
  name: 'GearTech Premium',
  segment: 'Oficina - Câmbio Automático e Motores',
  address: 'Avenida Cristina 1543, Campo Largo',
};

export async function generateOSPdf(os: any, items: any[], checklists: any[], payment?: any) {
  const doc = new jsPDF();
  let y = 15;

  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(COMPANY.name, 14, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(COMPANY.segment, 14, y);
  y += 4;
  doc.text(COMPANY.address, 14, y);
  y += 8;

  // OS Info
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`Ordem de Serviço: ${os.os_number}`, 14, y);
  y += 6;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${os.status}`, 14, y);
  doc.text(`Data: ${new Date(os.created_at).toLocaleDateString('pt-BR')}`, 120, y);
  y += 8;

  // Client
  doc.setFont('helvetica', 'bold');
  doc.text('Cliente', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(`Nome: ${os.clients?.nome_completo || '-'}`, 14, y); y += 4;
  doc.text(`CPF: ${os.clients?.cpf || '-'}`, 14, y);
  doc.text(`Tel: ${os.clients?.telefone || '-'}`, 120, y); y += 4;
  if (os.clients?.email) { doc.text(`Email: ${os.clients.email}`, 14, y); y += 4; }

  // Vehicle
  if (os.vehicles) {
    doc.text(`Veículo: ${os.vehicles.placa} - ${os.vehicles.marca || ''} ${os.vehicles.modelo || ''} ${os.vehicles.ano || ''}`, 14, y);
    y += 4;
    if (os.vehicles.km_atual) { doc.text(`KM: ${os.vehicles.km_atual.toLocaleString()}`, 14, y); y += 4; }
  }
  y += 4;

  // Complaint
  doc.setFont('helvetica', 'bold');
  doc.text('Reclamação:', 14, y); y += 5;
  doc.setFont('helvetica', 'normal');
  const splitReclamacao = doc.splitTextToSize(os.reclamacao_cliente || '', 180);
  doc.text(splitReclamacao, 14, y);
  y += splitReclamacao.length * 4 + 4;

  if (os.observacoes) {
    doc.setFont('helvetica', 'bold');
    doc.text('Observações:', 14, y); y += 5;
    doc.setFont('helvetica', 'normal');
    const splitObs = doc.splitTextToSize(os.observacoes, 180);
    doc.text(splitObs, 14, y);
    y += splitObs.length * 4 + 4;
  }

  // Items
  if (items.length > 0) {
    doc.autoTable({
      startY: y,
      head: [['Descrição', 'Qtd', 'Valor Unit.', 'Total']],
      body: items.map(it => [
        it.descricao,
        it.quantidade.toString(),
        `R$ ${it.valor_unitario.toFixed(2)}`,
        `R$ ${(it.total_item || 0).toFixed(2)}`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [35, 40, 50] },
      margin: { left: 14 },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // Totals
  doc.setFont('helvetica', 'normal');
  doc.text(`Mão de Obra: R$ ${(os.mao_de_obra_valor || 0).toFixed(2)}`, 120, y); y += 5;
  doc.text(`Peças: R$ ${(os.total_pecas || 0).toFixed(2)}`, 120, y); y += 5;
  doc.setFont('helvetica', 'bold');
  doc.text(`TOTAL: R$ ${(os.total_geral || 0).toFixed(2)}`, 120, y); y += 8;

  // Checklists
  for (const cl of checklists) {
    if (y > 250) { doc.addPage(); y = 15; }
    doc.setFont('helvetica', 'bold');
    doc.text(`Checklist de ${cl.type === 'ENTRY' ? 'Entrada' : 'Saída'}`, 14, y);
    y += 5;

    const clItems = [...(cl.checklist_items || [])].sort((a: any, b: any) => a.order_index - b.order_index);
    doc.autoTable({
      startY: y,
      head: [['Item', 'Status', 'Comentário']],
      body: clItems.map((item: any) => [item.label, item.status, item.comment || '-']),
      theme: 'striped',
      headStyles: { fillColor: [35, 40, 50] },
      margin: { left: 14 },
      columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 30 } },
    });
    y = doc.lastAutoTable.finalY + 4;

    if (cl.notes) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Notas: ${cl.notes}`, 14, y); y += 6;
    }

    // Photos reference
    const photos = cl.checklist_photos || [];
    if (photos.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.text(`${photos.length} foto(s) anexada(s) ao checklist`, 14, y);
      y += 6;
    }
  }

  // Payment section
  if (payment) {
    if (y > 250) { doc.addPage(); y = 15; }
    doc.setFont('helvetica', 'bold');
    doc.text('Pagamento', 14, y); y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Status: ${payment.status === 'PAID' ? 'Pago' : 'Pendente'}`, 14, y); y += 4;
    doc.text(`Método: ${payment.method === 'PIX' ? 'Pix' : 'Cartão'}`, 14, y); y += 4;
    doc.text(`Valor: R$ ${Number(payment.amount).toFixed(2)}`, 14, y); y += 4;
    if (payment.method === 'CARD') {
      doc.text(`Bandeira: ${payment.card_brand || '-'}  |  Parcelas: ${payment.installments || 1}x`, 14, y); y += 4;
    }
    if (payment.method === 'PIX' && payment.pix_reference) {
      doc.text(`Referência/TxID: ${payment.pix_reference}`, 14, y); y += 4;
    }
    if (payment.paid_at) {
      doc.text(`Pago em: ${new Date(payment.paid_at).toLocaleString('pt-BR')}`, 14, y); y += 4;
    }
    if (payment.notes) {
      doc.text(`Obs: ${payment.notes}`, 14, y); y += 4;
    }
    y += 4;
  }

  doc.save(`OS_${os.os_number}.pdf`);
}

export function generateDanfePdf(invoice: any, os: any) {
  const doc = new jsPDF();
  let y = 15;

  // DANFE Header
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(10, 10, 190, 30);

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DANFE - NFS-e (MOCK)', 105, 20, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('DOCUMENTO AUXILIAR DA NOTA FISCAL DE SERVIÇO ELETRÔNICA', 105, 26, { align: 'center' });
  doc.text(`Chave de Acesso: ${invoice.access_key}`, 105, 32, { align: 'center' });
  doc.text(`Nº ${invoice.invoice_number} | Série ${invoice.series}`, 105, 37, { align: 'center' });
  y = 48;

  // Emitente
  doc.setFont('helvetica', 'bold');
  doc.text('PRESTADOR', 14, y); y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(COMPANY.name, 14, y); y += 4;
  doc.text(COMPANY.address, 14, y); y += 4;
  doc.text(COMPANY.segment, 14, y); y += 8;

  // Destinatário
  const payload = invoice.payload_json as any;
  doc.setFont('helvetica', 'bold');
  doc.text('TOMADOR', 14, y); y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(`Nome: ${payload?.client?.nome || '-'}`, 14, y); y += 4;
  doc.text(`CPF: ${payload?.client?.cpf || '-'}`, 14, y); y += 4;
  if (payload?.client?.endereco) { doc.text(`Endereço: ${payload.client.endereco}`, 14, y); y += 4; }
  y += 4;

  // Discriminação
  doc.setFont('helvetica', 'bold');
  doc.text('DISCRIMINAÇÃO DOS SERVIÇOS', 14, y); y += 6;

  const bodyRows: string[][] = [];
  if (payload?.mao_de_obra > 0) {
    bodyRows.push(['Mão de Obra', '1', `R$ ${payload.mao_de_obra.toFixed(2)}`, `R$ ${payload.mao_de_obra.toFixed(2)}`]);
  }
  (payload?.items || []).forEach((item: any) => {
    bodyRows.push([item.descricao, item.quantidade.toString(), `R$ ${item.valor_unitario.toFixed(2)}`, `R$ ${item.total.toFixed(2)}`]);
  });

  doc.autoTable({
    startY: y,
    head: [['Descrição', 'Qtd', 'Valor', 'Total']],
    body: bodyRows,
    theme: 'grid',
    headStyles: { fillColor: [35, 40, 50] },
    margin: { left: 14 },
  });
  y = doc.lastAutoTable.finalY + 8;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`VALOR TOTAL: R$ ${(payload?.total_geral || 0).toFixed(2)}`, 14, y); y += 8;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text(`Status: ${invoice.status} | Emitido em: ${invoice.issued_at ? new Date(invoice.issued_at).toLocaleString('pt-BR') : '-'}`, 14, y); y += 4;
  doc.text('Este documento é uma simulação (MOCK) e não tem validade fiscal.', 14, y);

  doc.save(`DANFE_${invoice.invoice_number}.pdf`);
}
