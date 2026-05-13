import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; className: string }> = {
  // OS statuses
  DRAFT:          { label: 'Rascunho',            className: 'bg-muted text-muted-foreground' },
  IN_PROGRESS:    { label: 'Em Andamento',         className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  WAITING_PART:   { label: 'Aguardando Peça',      className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  READY:          { label: 'Pronto p/ Retirada',   className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500' },
  DELIVERED:      { label: 'Entregue',             className: 'bg-primary/10 text-primary' },
  CANCELED:       { label: 'Cancelada',            className: 'bg-destructive/10 text-destructive' },
  // Quote statuses
  SENT:           { label: 'Enviado',              className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  APPROVED:       { label: 'Aprovado',             className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500' },
  REJECTED:       { label: 'Recusado',             className: 'bg-destructive/10 text-destructive' },
  EXPIRED:        { label: 'Expirado',             className: 'bg-muted text-muted-foreground' },
  CONVERTED:      { label: 'Convertido em OS',     className: 'bg-primary/10 text-primary' },
  // Invoice statuses
  ISSUED:         { label: 'Emitida',              className: 'bg-green-100 text-green-700' },
  ERROR:          { label: 'Erro',                 className: 'bg-destructive/10 text-destructive' },
  // Checklist item statuses
  OK:             { label: 'OK',                   className: 'bg-green-100 text-green-700' },
  ATENCAO:        { label: 'Atenção',              className: 'bg-yellow-100 text-yellow-700' },
  NAO_OK:         { label: 'Não OK',               className: 'bg-destructive/10 text-destructive' },
  NA:             { label: 'N/A',                  className: 'bg-muted text-muted-foreground' },
};

export default function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = statusConfig[status] || { label: status, className: 'bg-muted text-muted-foreground' };
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold', config.className, className)}>
      {config.label}
    </span>
  );
}
