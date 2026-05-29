import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCompanies, useCreateCompany } from './hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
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
  const { data, isLoading, isError } = useCompanies({ q: debouncedQ || undefined, page, pageSize: 20 });
  const create = useCreateCompany();
  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Companies</h1>
        <Button onClick={() => setDrawer(true)}>+ New company</Button>
      </div>
      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search companies…"
        aria-label="Search companies"
        className="w-72 rounded-md border border-slate-300 px-3 py-2 text-sm" />
      {isLoading ? <Spinner /> : isError ? <ErrorState /> : (
        <>
          <Table>
            <THead><TR><TH>Name</TH><TH>Industry</TH><TH>Contacts</TH><TH>Deals</TH><TH>Owner</TH></TR></THead>
            <tbody>
              {data?.data.map((c) => (
                <TR key={c.id} onClick={() => navigate(`/companies/${c.id}`)}>
                  <TD>{c.name}</TD><TD>{c.industry ?? '—'}</TD>
                  <TD>{c._count?.contacts ?? 0}</TD><TD>{c._count?.deals ?? 0}</TD>
                  <TD>{c.owner?.fullName ?? '—'}</TD>
                </TR>
              ))}
              {data?.data.length === 0 && <TR><TD>No companies.</TD></TR>}
            </tbody>
          </Table>
          <div className="flex items-center justify-between text-sm">
            <span>{data?.meta.total ?? 0} companies</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span>Page {page} / {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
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
