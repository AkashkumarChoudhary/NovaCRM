import { useState } from 'react';
import { useDeal, useUpdateDeal } from './hooks';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { CommentThread } from '@/components/CommentThread';
import { ActivityFeed } from '@/components/ActivityFeed';
import { useToastStore } from '@/store/toastStore';

export function DealDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading } = useDeal(id);
  const update = useUpdateDeal(id);
  const push = useToastStore((s) => s.push);
  const [title, setTitle] = useState<string | null>(null);
  const [value, setValue] = useState<string | null>(null);

  const save = async () => {
    await update.mutateAsync({
      ...(title !== null ? { title } : {}),
      ...(value !== null ? { value: Number(value) } : {}),
    });
    push('Deal updated', 'success');
    setTitle(null); setValue(null);
  };

  return (
    <Drawer open onClose={onClose} title="Deal">
      {isLoading || !data ? <Spinner /> : (
        <div className="space-y-6">
          <div className="space-y-3">
            <Input label="Title" value={title ?? data.title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="Value" type="number" value={value ?? String(data.value)} onChange={(e) => setValue(e.target.value)} />
            <div className="text-sm text-slate-500">Stage: {data.pipelineStage?.name} · {data.probability}%</div>
            {(title !== null || value !== null) && <Button size="sm" loading={update.isPending} onClick={save}>Save changes</Button>}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Tasks</h3>
            <ul className="space-y-1 text-sm">
              {data.tasks.map((t) => <li key={t.id}>{t.title} — {t.status}</li>)}
              {data.tasks.length === 0 && <li className="text-slate-400">None</li>}
            </ul>
          </div>

          <CommentThread entityType="deal" entityId={id} />
          <ActivityFeed entityType="deal" entityId={id} />
        </div>
      )}
    </Drawer>
  );
}
