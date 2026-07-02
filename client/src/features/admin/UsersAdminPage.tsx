import { useState } from 'react';
import { Search } from 'lucide-react';
import { useUsers, useUpdateUser } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';
import type { Role } from '@/types';

const ROLES: Role[] = ['ADMIN', 'MANAGER', 'SALES_REP'];

export function UsersAdminPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useUsers(q || undefined);
  const update = useUpdateUser();

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Users</h2>
      <div className="w-72">
        <Input id="user-search" aria-label="Search users" icon={<Search />} value={q}
          onChange={(e) => setQ(e.target.value)} placeholder="Search users…" />
      </div>
      {isLoading ? <TableSkeleton rows={3} /> : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Role</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((u) => (
              <TR key={u.id}>
                <TD>{u.fullName}</TD>
                <TD>{u.email}</TD>
                <TD>
                  <div className="w-36">
                    <Select aria-label={`Role for ${u.fullName}`} value={u.role} className="h-8 text-xs"
                      onChange={(e) => update.mutate({ id: u.id, input: { role: e.target.value as Role } })}>
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Select>
                  </div>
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
