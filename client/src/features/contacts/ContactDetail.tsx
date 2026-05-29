import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useContact, useUpdateContact } from './hooks';
import { ContactForm } from './ContactForm';
import { CommentThread } from '@/components/CommentThread';
import { ActivityFeed } from '@/components/ActivityFeed';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToastStore } from '@/store/toastStore';

export function ContactDetail() {
  const { id = '' } = useParams();
  const { data, isLoading, isError } = useContact(id);
  const update = useUpdateContact(id);
  const push = useToastStore((s) => s.push);
  const [editing, setEditing] = useState(false);

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState />;
  if (!data) return <Spinner />;

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-2 space-y-6">
        <div className="rounded-lg border bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-xl font-semibold">{data.firstName} {data.lastName}</h1>
            <Button variant="secondary" size="sm" onClick={() => setEditing((e) => !e)}>{editing ? 'Cancel' : 'Edit'}</Button>
          </div>
          {editing ? (
            <ContactForm key={data.id} initial={data} submitting={update.isPending} onSubmit={async (input) => {
              await update.mutateAsync(input); push('Contact updated', 'success'); setEditing(false);
            }} />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-400">Email</dt><dd>{data.email ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Phone</dt><dd>{data.phone ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Company</dt><dd>{data.company?.name ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Status</dt><dd><Badge tone="blue">{data.status}</Badge></dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Notes</dt><dd>{data.notes ?? '—'}</dd></div>
            </dl>
          )}
        </div>

        <div className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-semibold">Related deals</h2>
          <ul className="space-y-1 text-sm">
            {data.deals.map((d) => <li key={d.id}>{d.title} — {d.pipelineStage?.name}</li>)}
            {data.deals.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-lg border bg-white p-5">
          <h2 className="mb-3 font-semibold">Related tasks</h2>
          <ul className="space-y-1 text-sm">
            {data.tasks.map((t) => <li key={t.id}>{t.title} — {t.status}</li>)}
            {data.tasks.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-lg border bg-white p-5">
          <CommentThread entityType="contact" entityId={id} />
        </div>
      </div>

      <div className="rounded-lg border bg-white p-5">
        <ActivityFeed entityType="contact" entityId={id} />
      </div>
    </div>
  );
}
