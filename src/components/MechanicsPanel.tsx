import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

interface MechanicsPanelProps {
  serviceOrderId: string;
  readOnly?: boolean;
}

interface Mechanic {
  id: string;
  name: string;
}

export default function MechanicsPanel({ serviceOrderId, readOnly = false }: MechanicsPanelProps) {
  const [allMechanics, setAllMechanics] = useState<Mechanic[]>([]);
  const [assigned, setAssigned] = useState<{ id: string; mechanic: Mechanic }[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [{ data: mechanics }, { data: assignments }] = await Promise.all([
      supabase.from('mechanics').select('id, name').eq('active', true).order('name'),
      supabase.from('service_order_mechanics').select('id, mechanic_id, mechanics(id, name)').eq('service_order_id', serviceOrderId),
    ]);
    setAllMechanics(mechanics || []);
    setAssigned(
      (assignments || []).map((a: any) => ({ id: a.id, mechanic: a.mechanics }))
    );
    setLoading(false);
  }, [serviceOrderId]);

  useEffect(() => { load(); }, [load]);

  const assignedIds = new Set(assigned.map(a => a.mechanic.id));
  const available = allMechanics.filter(m => !assignedIds.has(m.id));

  const handleAdd = async (mechanicId: string) => {
    if (!mechanicId) return;
    const { error } = await supabase.from('service_order_mechanics').insert({
      service_order_id: serviceOrderId,
      mechanic_id: mechanicId,
    });
    if (error) { 
      console.error('Insert error:', error);
      toast.error('Erro ao adicionar mecânico'); 
      return; 
    }
    toast.success('Mecânico adicionado');
    setSelectedId('');
    load();
  };

  const handleRemove = async (assignmentId: string) => {
    const { error } = await supabase.from('service_order_mechanics').delete().eq('id', assignmentId);
    if (error) { toast.error('Erro ao remover mecânico'); return; }
    toast.success('Mecânico removido');
    load();
  };

  if (loading) return <Card className="glass-card"><CardContent className="p-4 text-center text-sm text-muted-foreground">Carregando...</CardContent></Card>;

  return (
    <Card className="glass-card">
      <CardContent className="p-4 space-y-4">
        <h3 className="text-sm font-semibold">Mecânicos Atribuídos</h3>

        {assigned.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">Nenhum mecânico atribuído</p>
        ) : (
          <div className="space-y-2">
            {assigned.map(a => (
              <div key={a.id} className="flex items-center justify-between text-sm border-b border-border/50 pb-2">
                <span className="font-medium">{a.mechanic.name}</span>
                {!readOnly && (
                  <Button variant="ghost" size="icon" onClick={() => handleRemove(a.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {!readOnly && available.length > 0 && (
          <div className="flex gap-2">
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Selecionar mecânico" />
              </SelectTrigger>
              <SelectContent>
                {available.map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={handleAdd} disabled={!selectedId}>
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
