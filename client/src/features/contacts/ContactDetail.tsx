import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useContact, useUpdateContact } from './hooks';
import { ContactForm } from './ContactForm';
import { CommentThread } from '@/components/CommentThread';
import { ActivityFeed } from '@/components/ActivityFeed';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToastStore } from '@/store/toastStore';

export function ContactDetail() {
  const { id = '' } = useParams();
  const { data, isLoading, isError, refetch } = useContact(id);
  const update = useUpdateContact(id);
  const push = useToastStore((s) => s.push);
  const [editing, setEditing] = useState(false);

  if (isLoading) return <CardSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data) return <CardSkeleton />;

  return (
    <div className="space-y-4">
      <Link to="/contacts" className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Contacts
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">{data.firstName} {data.lastName}</h1>
              <Badge tone="indigo">{data.status}</Badge>
            </div>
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
              <div><dt className="text-slate-400">Status</dt><dd><Badge tone="indigo">{data.status}</Badge></dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Notes</dt><dd>{data.notes ?? '—'}</dd></div>
            </dl>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Related deals</h2>
          <ul className="space-y-1 text-sm">
            {data.deals.map((d) => <li key={d.id}>{d.title} — {d.pipelineStage?.name}</li>)}
            {data.deals.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Related tasks</h2>
          <ul className="space-y-1 text-sm">
            {data.tasks.map((t) => <li key={t.id}>{t.title} — {t.status}</li>)}
            {data.tasks.length === 0 && <li className="text-slate-400">None</li>}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <CommentThread entityType="contact" entityId={id} />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <ActivityFeed entityType="contact" entityId={id} />
      </div>
      </div>
    </div>
  );
}
