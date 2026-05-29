import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useContacts, useCreateContact } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { ContactForm } from './ContactForm';
import { useToastStore } from '@/store/toastStore';
import type { ContactStatus } from '@/types';

const statusTone: Record<ContactStatus, 'gray' | 'blue' | 'green' | 'amber'> = {
  LEAD: 'amber', ACTIVE: 'blue', CUSTOMER: 'green', INACTIVE: 'gray',
};

export function ContactList() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);

  const { data, isLoading, isError } = useContacts({ q: debouncedQ || undefined, status: status || undefined, page, pageSize: 20 });
  const create = useCreateContact();

  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <Button onClick={() => setDrawer(true)}>+ New contact</Button>
      </div>

      <div className="flex gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email, company…"
          aria-label="Search contacts"
          className="w-72 rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filter by status"
          className="rounded-md border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {isLoading ? <Spinner /> : isError ? <ErrorState /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Company</TH><TH>Status</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD>{c.firstName} {c.lastName}</TD>
                  <TD>{c.email ?? '—'}</TD>
                  <TD>{c.company?.name ?? '—'}</TD>
                  <TD><Badge tone={statusTone[c.status]}>{c.status}</Badge></TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && <TR><TD>No contacts found.</TD></TR>}
            </tbody>
          </Table>

          <div className="flex items-center justify-between text-sm">
            <span>{data?.meta.total ?? 0} contacts</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span>Page {page} / {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New contact">
        <ContactForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input);
          push('Contact created', 'success');
          setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
