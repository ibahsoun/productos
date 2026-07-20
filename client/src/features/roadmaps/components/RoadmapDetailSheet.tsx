import { useState, type ReactNode } from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import type { RoadmapItem } from '@productos/shared';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RoadmapStatusBadge } from '@/components/ui/status-badge';
import { shortDate } from '@/lib/format';
import { useDeleteRoadmapItem } from '../api/useRoadmap';

interface RoadmapDetailSheetProps {
  item: RoadmapItem | null;
  open: boolean;
  onClose: () => void;
  onEdit: (item: RoadmapItem) => void;
}

/** Detail panel for a roadmap milestone — with Edit and Delete actions. */
export function RoadmapDetailSheet({ item, open, onClose, onEdit }: RoadmapDetailSheetProps) {
  const deleteItem = useDeleteRoadmapItem();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!item) return null;

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    deleteItem.mutate(item.id, { onSuccess: onClose });
  };

  return (
    <Sheet
      open={open}
      onClose={() => {
        setConfirmDelete(false);
        onClose();
      }}
      title={item.title}
      description={item.quarter}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            className={confirmDelete ? 'text-destructive hover:text-destructive' : 'text-muted-foreground'}
            disabled={deleteItem.isPending}
            onClick={handleDelete}
          >
            {deleteItem.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 />
            )}
            {confirmDelete ? 'Confirm delete' : 'Delete'}
          </Button>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setConfirmDelete(false);
                onEdit(item);
              }}
            >
              <Pencil />
              Edit
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setConfirmDelete(false);
                onClose();
              }}
            >
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <RoadmapStatusBadge status={item.status} />
          <span className="font-mono text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
            {item.quarter}
          </span>
        </div>

        <Detail label="Progress">
          <div className="flex items-center gap-3">
            <Progress value={item.progress} className="flex-1" />
            <span className="text-sm font-medium tabular-nums">{item.progress}%</span>
          </div>
        </Detail>

        <div className="grid grid-cols-2 gap-4">
          <Detail label="Start">
            <span className="font-mono text-sm tabular-nums text-foreground">
              {shortDate(item.startDate)}
            </span>
          </Detail>
          <Detail label="Release">
            <span className="font-mono text-sm tabular-nums text-foreground">
              {shortDate(item.endDate)}
            </span>
          </Detail>
        </div>

        {item.description && (
          <Detail label="Description">
            <p className="text-sm leading-relaxed text-foreground">{item.description}</p>
          </Detail>
        )}
      </div>
    </Sheet>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}
