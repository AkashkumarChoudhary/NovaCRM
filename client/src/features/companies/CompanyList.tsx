import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Building2 } from 'lucide-react';
import { useCompanies, useCreateCompany } from './hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { CompanyForm } from './CompanyForm';
import { useToastStore } from '@/store/toastStore';

export function CompanyList() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));
  const { data, isLoading, isError, refetch } = useCompanies({ q: debouncedQ || undefined, page, pageSize: 20 });
  const create = useCreateCompany();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Companies"
        description="Organizations your contacts and deals belong to."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New company</Button>}
      />

      <div className="w-72">
        <Input id="company-search" aria-label="Search companies" icon={<Search />} value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search companies…" />
      </div>

      {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Industry</TH><TH>Contacts</TH><TH>Deals</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/companies/${c.id}`)}>
                  <TD><span className="font-medium text-slate-900">{c.name}</span></TD>
                  <TD>{c.industry ?? '—'}</TD>
                  <TD>{c._count?.contacts ?? 0}</TD>
                  <TD>{c._count?.deals ?? 0}</TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <TD colSpan={5}>
                    {debouncedQ ? (
                      <EmptyState icon={Search} title="No matching companies" description="Try a different search." />
                    ) : (
                      <EmptyState icon={Building2} title="No companies yet"
                        description="Companies group your contacts and deals. Create your first one."
                        action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New company</Button>} />
                    )}
                  </TD>
                </tr>
              )}
            </tbody>
          </Table>
          {data && <Pagination page={page} pageSize={data.meta.pageSize} total={data.meta.total} onPageChange={setPage} label="companies" />}
        </>
      )}

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New company">
        <CompanyForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Company created', 'success'); setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
