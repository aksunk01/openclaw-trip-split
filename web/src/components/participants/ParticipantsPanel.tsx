import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import type { Tag } from '@/lib/types';
import { initials } from '@/lib/format';
import { useAddTag, useTags, useUpdateTag } from '@/hooks/api/tags';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DeleteParticipantDialog } from './DeleteParticipantDialog';

export function ParticipantsPanel({ tripId }: { tripId: string }) {
  const { data: tags } = useTags(tripId);
  const addTag = useAddTag(tripId);
  const updateTag = useUpdateTag(tripId);
  const [newName, setNewName] = useState('');
  const [editTarget, setEditTarget] = useState<Tag | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null);

  async function handleAdd() {
    if (!newName.trim()) return;
    try {
      await addTag.mutateAsync(newName.trim());
      setNewName('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add participant');
    }
  }

  async function handleRename() {
    if (!editTarget || !editName.trim()) return;
    try {
      await updateTag.mutateAsync({ id: editTarget.id, name: editName.trim() });
      setEditTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not rename participant');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Participants
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {tags?.map((tag) => (
            <Popover key={tag.id} open={editTarget?.id === tag.id} onOpenChange={(v) => !v && setEditTarget(null)}>
              <PopoverTrigger asChild>
                <button type="button">
                  <Badge variant="outline" className="gap-1.5 py-1.5 pr-2 pl-1.5">
                    <Avatar className="size-4">
                      <AvatarFallback className="text-[9px]">{initials(tag.name)}</AvatarFallback>
                    </Avatar>
                    {tag.name}
                  </Badge>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-44 p-1" align="start">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    setEditTarget(tag);
                    setEditName(tag.name);
                  }}
                >
                  <Pencil className="size-3.5" /> Rename
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-destructive hover:bg-destructive/10"
                  onClick={() => setDeleteTarget(tag)}
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              </PopoverContent>
            </Popover>
          ))}
          {!tags?.length && <p className="text-sm text-muted-foreground">No participants yet.</p>}
        </div>

        {editTarget && (
          <div className="flex gap-2 rounded-lg border bg-muted/40 p-2">
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus className="h-8" />
            <Button size="sm" className="h-8" onClick={handleRename}>
              Save
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
          </div>
        )}

        <div className="flex gap-2">
          <Input
            value={newName}
            placeholder="Add a person..."
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <Button onClick={handleAdd} disabled={addTag.isPending} size="icon" variant="outline" aria-label="Add participant">
            {addTag.isPending ? <UserPlus className="size-4 animate-pulse" /> : <Plus className="size-4" />}
          </Button>
        </div>
      </CardContent>

      <DeleteParticipantDialog
        tripId={tripId}
        tags={tags ?? []}
        target={deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      />
    </Card>
  );
}
