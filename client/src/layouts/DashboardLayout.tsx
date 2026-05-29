import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useLogout } from '@/features/auth/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import type { Role } from '@/types';

const nav: { to: string; label: string; end?: boolean; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/contacts', label: 'Contacts' },
  { to: '/companies', label: 'Companies' },
  { to: '/deals', label: 'Deals' },
  { to: '/tasks', label: 'Tasks' },
  { to: '/reports', label: 'Reports' },
  { to: '/admin', label: 'Admin', roles: ['ADMIN'] },
];

export function DashboardLayout() {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useLogout();
  const navigate = useNavigate();

  const onLogout = async () => { await logout.mutateAsync(); navigate('/login'); };

  return (
    <div className="flex min-h-screen">
      <aside className={cn('flex flex-col border-r bg-white transition-all', sidebarCollapsed ? 'w-16' : 'w-60')}>
        <div className="flex h-14 items-center px-4 text-lg font-bold text-brand-700">{sidebarCollapsed ? 'N' : 'NovaCRM'}</div>
        <nav className="flex-1 space-y-1 px-2">
          {nav.filter((n) => !n.roles || (user && n.roles.includes(user.role))).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cn('block rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100')}>
              {sidebarCollapsed ? n.label[0] : n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={toggleSidebar} className="m-2 rounded-md px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">
          {sidebarCollapsed ? '»' : '« Collapse'}
        </button>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-3 border-b bg-white px-6">
          <Avatar name={user?.fullName ?? '?'} src={user?.avatarUrl} />
          <span className="text-sm font-medium">{user?.fullName}</span>
          <button onClick={onLogout} className="text-sm text-slate-500 hover:text-red-600">Logout</button>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
