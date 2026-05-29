import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCompany, useUpdateCompany } from './hooks';
import { CompanyForm } from './CompanyForm';
import { ActivityFeed } from '@/components/ActivityFeed';
import { CommentThread } from '@/components/CommentThread';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { useToastStore } from '@/store/toastStore';

export function CompanyDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useCompany(id);
  const update = useUpdateCompany(id);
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
            <h1 className="text-xl font-semibold">{data.name}</h1>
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
        <div className="rounded-lg border bg-white p-5">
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
        <div className="rounded-lg border bg-white p-5"><CommentThread entityType="company" entityId={id} /></div>
      </div>
      <div className="rounded-lg border bg-white p-5"><ActivityFeed entityType="company" entityId={id} /></div>
    </div>
  );
}
