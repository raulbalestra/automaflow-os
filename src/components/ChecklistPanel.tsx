import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Camera, Loader2, CheckCircle, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import StatusBadge from '@/components/StatusBadge';
import { getTemplateItems } from '@/lib/checklist-template';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

interface Props {
  serviceOrderId: string;
  type: 'ENTRY' | 'EXIT';
  checklists: any[];
  onRefresh: () => void;
}

const STATUS_OPTIONS = [
  { value: 'OK', label: 'OK' },
  { value: 'ATENCAO', label: 'Atenção' },
  { value: 'NAO_OK', label: 'Não OK' },
  { value: 'NA', label: 'N/A' },
];

export default function ChecklistPanel({ serviceOrderId, type, checklists, onRefresh }: Props) {
  const { user } = useAuth();
  const checklist = checklists.find(c => c.type === type);
  const [creating, setCreating] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const createChecklist = async () => {
    setCreating(true);
    const templateItems = getTemplateItems(type);

    const { data: cl, error } = await supabase.from('checklists').insert({
      service_order_id: serviceOrderId,
      type,
    }).select().single();

    if (error || !cl) { toast.error('Erro ao criar checklist'); setCreating(false); return; }

    await supabase.from('checklist_items').insert(
      templateItems.map(t => ({
        checklist_id: cl.id,
        label: t.label,
        order_index: t.order_index,
        status: 'NA',
      }))
    );

    toast.success(`Checklist de ${type === 'ENTRY' ? 'entrada' : 'saída'} criado`);
    onRefresh();
    setCreating(false);
  };

  const updateItemStatus = async (itemId: string, status: string) => {
    await supabase.from('checklist_items').update({ status }).eq('id', itemId);
    onRefresh();
  };

  const updateItemComment = async (itemId: string, comment: string) => {
    await supabase.from('checklist_items').update({ comment }).eq('id', itemId);
  };

  const updateNotes = async (notes: string) => {
    await supabase.from('checklists').update({ notes }).eq('id', checklist.id);
  };

  const completeChecklist = async () => {
    setCompleting(true);
    await supabase.from('checklists').update({ completed: true }).eq('id', checklist.id);
    await supabase.from('audit_logs').insert({
      user_id: user?.id,
      action: `COMPLETE_CHECKLIST_${type}`,
      entity_type: 'checklist',
      entity_id: checklist.id,
    });
    toast.success('Checklist concluído!');
    onRefresh();
    setCompleting(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !checklist) return;
    setUploading(true);

    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop();
      const path = `${checklist.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('checklist-photos').upload(path, file);
      if (uploadError) { toast.error('Erro no upload'); continue; }

      const { data: urlData } = supabase.storage.from('checklist-photos').getPublicUrl(path);
      await supabase.from('checklist_photos').insert({
        checklist_id: checklist.id,
        url: urlData.publicUrl,
        caption: '',
      });
      await supabase.from('audit_logs').insert({
        user_id: user?.id,
        action: 'UPLOAD_PHOTO',
        entity_type: 'checklist_photo',
        entity_id: checklist.id,
      });
    }

    toast.success('Fotos enviadas!');
    onRefresh();
    setUploading(false);
    e.target.value = '';
  };

  const deletePhoto = async (photoId: string) => {
    await supabase.from('checklist_photos').delete().eq('id', photoId);
    toast.success('Foto removida');
    onRefresh();
  };

  if (!checklist) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground mb-4">Checklist de {type === 'ENTRY' ? 'entrada' : 'saída'} não iniciado</p>
          <Button onClick={createChecklist} disabled={creating} className="bg-accent text-accent-foreground hover:bg-accent/90">
            {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Iniciar Checklist
          </Button>
        </CardContent>
      </Card>
    );
  }

  const sortedItems = [...(checklist.checklist_items || [])].sort((a: any, b: any) => a.order_index - b.order_index);
  const photos = checklist.checklist_photos || [];

  return (
    <Card className="glass-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-semibold">
            Checklist de {type === 'ENTRY' ? 'Entrada' : 'Saída'}
          </h3>
          {checklist.completed && <StatusBadge status="OK" className="!text-xs" />}
        </div>

        {/* Items */}
        <div className="space-y-3">
          {sortedItems.map((item: any) => (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm flex-1">{item.label}</span>
                <div className="flex gap-1">
                  {STATUS_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      disabled={checklist.completed}
                      onClick={() => updateItemStatus(item.id, opt.value)}
                      className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                        item.status === opt.value
                          ? opt.value === 'OK' ? 'bg-success/20 border-success text-success'
                            : opt.value === 'ATENCAO' ? 'bg-warning/20 border-warning text-warning'
                            : opt.value === 'NAO_OK' ? 'bg-destructive/10 border-destructive text-destructive'
                            : 'bg-muted border-border text-muted-foreground'
                          : 'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {!checklist.completed && (
                <Input
                  placeholder="Comentário..."
                  defaultValue={item.comment || ''}
                  onBlur={e => updateItemComment(item.id, e.target.value)}
                  className="text-xs h-8"
                />
              )}
              {checklist.completed && item.comment && (
                <p className="text-xs text-muted-foreground pl-2">💬 {item.comment}</p>
              )}
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <Textarea
            placeholder="Notas gerais do checklist..."
            defaultValue={checklist.notes || ''}
            onBlur={e => updateNotes(e.target.value)}
            disabled={checklist.completed}
            rows={2}
          />
        </div>

        {/* Photos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Fotos ({photos.length})</span>
            {!checklist.completed && (
              <label className="cursor-pointer">
                <input type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                <span className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                  {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
                  Tirar / Enviar Foto
                </span>
              </label>
            )}
          </div>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo: any) => (
                <div key={photo.id} className="relative group">
                  <img src={photo.url} alt={photo.caption || 'Foto'} className="w-full h-24 object-cover rounded-lg" />
                  {!checklist.completed && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="absolute top-1 right-1 bg-destructive/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="h-3 w-3 text-destructive-foreground" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover foto?</AlertDialogTitle>
                          <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deletePhoto(photo.id)}>Remover</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Complete */}
        {!checklist.completed && (
          <Button onClick={completeChecklist} disabled={completing} className="w-full bg-success text-success-foreground hover:bg-success/90">
            {completing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Concluir Checklist
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
