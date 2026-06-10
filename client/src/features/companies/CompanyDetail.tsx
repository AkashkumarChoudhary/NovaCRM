import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useCompany, useUpdateCompany } from './hooks';
import { CompanyForm } from './CompanyForm';
import { ActivityFeed } from '@/components/ActivityFeed';
import { CommentThread } from '@/components/CommentThread';
import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { useToastStore } from '@/store/toastStore';

export function CompanyDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useCompany(id);
  const update = useUpdateCompany(id);
  const push = useToastStore((s) => s.push);
  const [editing, setEditing] = useState(false);
  if (isLoading) return <CardSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data) return <CardSkeleton />;
  return (
    <div className="space-y-4">
      <Link to="/companies" className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Companies
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-xl font-semibold text-slate-900">{data.name}</h1>
            <Button variant="secondary" size="sm" onClick={() => setEditing((e) => !e)}>{editing ? 'Cancel' : 'Edit'}</Button>
          </div>
          {editing ? (
            <CompanyForm key={data.id} initial={data} submitting={update.isPending} onSubmit={async (input) => {
              await update.mutateAsync(input); push('Company updated', 'success'); setEditing(false);
            }} />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-400">Website</dt><dd>{data.website ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Industry</dt><dd>{data.industry ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Size</dt><dd>{data.size ?? '—'}</dd></div>
            </dl>
          )}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Contacts</h2>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Status</TH></TR></THead>
            <tbody>
              {data.contacts.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD>{c.firstName} {c.lastName}</TD><TD>{c.email ?? '—'}</TD><TD>{c.status}</TD>
                </TR>
              ))}
              {data.contacts.length === 0 && <TR><TD>No contacts.</TD></TR>}
            </tbody>
          </Table>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"><CommentThread entityType="company" entityId={id} /></div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"><ActivityFeed entityType="company" entityId={id} /></div>
      </div>
    </div>
  );
}
