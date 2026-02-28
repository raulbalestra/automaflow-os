import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Rascunho', className: 'bg-muted text-muted-foreground' },
  IN_PROGRESS: { label: 'Em Andamento', className: 'bg-accent/20 text-accent-foreground' },
  READY: { label: 'Pronta', className: 'bg-success/20 text-success' },
  DELIVERED: { label: 'Entregue', className: 'bg-primary/10 text-primary' },
  CANCELED: { label: 'Cancelada', className: 'bg-destructive/10 text-destructive' },
  ISSUED: { label: 'Emitida', className: 'bg-success/20 text-success' },
  ERROR: { label: 'Erro', className: 'bg-destructive/10 text-destructive' },
  OK: { label: 'OK', className: 'bg-success/20 text-success' },
  ATENCAO: { label: 'Atenção', className: 'bg-warning/20 text-warning' },
  NAO_OK: { label: 'Não OK', className: 'bg-destructive/10 text-destructive' },
  NA: { label: 'N/A', className: 'bg-muted text-muted-foreground' },
};

export default function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = statusConfig[status] || { label: status, className: 'bg-muted text-muted-foreground' };
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold", config.className, className)}>
      {config.label}
    </span>
  );
}
