import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Users } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { useContacts, useCreateContact } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ContactForm } from './ContactForm';
import { useToastStore } from '@/store/toastStore';
import type { ContactStatus } from '@/types';

const statusTone: Record<ContactStatus, 'gray' | 'blue' | 'green' | 'amber'> = {
  LEAD: 'amber', ACTIVE: 'blue', CUSTOMER: 'green', INACTIVE: 'gray',
};

export function ContactList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));

  const urlQ = searchParams.get('q');
  useEffect(() => {
    if (urlQ !== null) {
      setQ(urlQ);
      setPage(1);
    }
  }, [urlQ]);

  const { data, isLoading, isError, refetch } = useContacts({ q: debouncedQ || undefined, status: status || undefined, page, pageSize: 20 });
  const create = useCreateContact();

  const filtering = Boolean(debouncedQ || status);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Contacts"
        description="People you sell to, with their status and owner."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New contact</Button>}
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-72">
          <Input id="contact-search" aria-label="Search contacts" icon={<Search />} value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email, company…" />
        </div>
        <div className="w-44">
          <Select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
      </div>

      {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Email</TH><TH>Company</TH><TH>Status</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/contacts/${c.id}`)}>
                  <TD><span className="font-medium text-slate-900">{c.firstName} {c.lastName}</span></TD>
                  <TD>{c.email ?? '—'}</TD>
                  <TD>{c.company?.name ?? '—'}</TD>
                  <TD><Badge tone={statusTone[c.status]}>{c.status}</Badge></TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <TD colSpan={5}>
                    {filtering ? (
                      <EmptyState icon={Search} title="No matching contacts"
                        description="Try a different search or clear the status filter." />
                    ) : (
                      <EmptyState icon={Users} title="No contacts yet"
                        description="Contacts are the people you sell to. Create your first one to get started."
                        action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New contact</Button>} />
                    )}
                  </TD>
                </tr>
              )}
            </tbody>
          </Table>
          {data && <Pagination page={page} pageSize={data.meta.pageSize} total={data.meta.total} onPageChange={setPage} label="contacts" />}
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
