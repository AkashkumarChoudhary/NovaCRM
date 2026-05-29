import { useState } from 'react';
import { useUsers, useUpdateUser } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import type { Role } from '@/types';

const ROLES: Role[] = ['ADMIN', 'MANAGER', 'SALES_REP'];

export function UsersAdminPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useUsers(q || undefined);
  const update = useUpdateUser();

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Users</h2>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…"
        className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm" />
      {isLoading ? <Spinner /> : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Role</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((u) => (
              <TR key={u.id}>
                <TD>{u.fullName}</TD>
                <TD>{u.email}</TD>
                <TD>
                  <select value={u.role} onChange={(e) => update.mutate({ id: u.id, input: { role: e.target.value as Role } })}
                    className="rounded border border-slate-300 px-2 py-1 text-xs">
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </TD>
                <TD>
                  <button onClick={() => update.mutate({ id: u.id, input: { isActive: !u.isActive } })}>
                    <Badge tone={u.isActive ? 'green' : 'gray'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  </button>
                </TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
