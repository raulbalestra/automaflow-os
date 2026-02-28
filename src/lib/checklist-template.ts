export interface ChecklistTemplateItem {
  label: string;
  order_index: number;
  exitOnly?: boolean;
}

export const CHECKLIST_TEMPLATE: ChecklistTemplateItem[] = [
  { label: 'Documentos / CRLV', order_index: 0 },
  { label: 'Quilometragem', order_index: 1 },
  { label: 'Nível de combustível', order_index: 2 },
  { label: 'Luzes (farol, seta, freio)', order_index: 3 },
  { label: 'Pneus (estado)', order_index: 4 },
  { label: 'Estepe', order_index: 5 },
  { label: 'Ferramentas / macaco', order_index: 6 },
  { label: 'Rádio / multimídia', order_index: 7 },
  { label: 'Ar condicionado', order_index: 8 },
  { label: 'Vidros / travas', order_index: 9 },
  { label: 'Lataria (riscos / amassados)', order_index: 10 },
  { label: 'Para-brisa', order_index: 11 },
  { label: 'Itens pessoais (observação)', order_index: 12 },
  { label: 'Teste de funcionamento', order_index: 13, exitOnly: true },
];

export function getTemplateItems(type: 'ENTRY' | 'EXIT'): ChecklistTemplateItem[] {
  return CHECKLIST_TEMPLATE.filter(item => !item.exitOnly || type === 'EXIT');
}
