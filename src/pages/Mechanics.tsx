import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

interface Mechanic {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
}

export default function Mechanics() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    if (profile && !isAdmin) navigate('/');
  }, [profile, isAdmin, navigate]);

  const load = async () => {
    const { data } = await supabase.from('mechanics').select('*').order('name');
    setMechanics(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name) return;
    const { error } = await supabase.from('mechanics').insert({ name });
    if (error) { toast.error('Erro ao adicionar mecânico'); return; }
    toast.success('Mecânico adicionado');
    setNewName('');
    load();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('mechanics').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir mecânico'); return; }
    toast.success('Mecânico excluído');
    load();
  };

  if (!isAdmin) return null;

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold">Mecânicos</h1>

      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Input
              placeholder="Nome do mecânico"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
            />
            <Button onClick={handleAdd} className="bg-accent text-accent-foreground hover:bg-accent/90">
              Adicionar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Lista de Mecânicos</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Carregando...</p>
          ) : mechanics.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum mecânico cadastrado</p>
          ) : (
            <div className="space-y-2">
              {mechanics.map(m => (
                <div key={m.id} className="flex items-center justify-between text-sm border-b border-border/50 pb-2">
                  <span className="font-medium">{m.name}</span>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir {m.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          O mecânico será removido de todas as OS em que está atribuído. Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(m.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Sim, excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
