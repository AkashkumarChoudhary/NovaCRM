import { FormEvent, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, Kanban, CheckSquare, BarChart3, Settings,
  Search, Plus, ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useLogout } from '@/features/auth/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Menu, MenuItem } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import type { Role } from '@/types';

const nav: { to: string; label: string; icon: LucideIcon; end?: boolean; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/deals', label: 'Deals', icon: Kanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin', label: 'Admin', icon: Settings, roles: ['ADMIN'] },
];

const quickCreate = [
  { label: 'New contact', icon: Users, to: '/contacts?new=1' },
  { label: 'New company', icon: Building2, to: '/companies?new=1' },
  { label: 'New deal', icon: Kanban, to: '/deals?new=1' },
  { label: 'New task', icon: CheckSquare, to: '/tasks?new=1' },
];

export function DashboardLayout() {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useLogout();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const onLogout = async () => { await logout.mutateAsync(); navigate('/login'); };
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (q) navigate(`/contacts?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="flex min-h-screen">
      <aside className={cn('flex flex-col border-r border-slate-200 bg-white transition-all', sidebarCollapsed ? 'w-16' : 'w-60')}>
        <div className={cn('flex h-14 items-center gap-2.5 px-4', sidebarCollapsed && 'justify-center px-0')}>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white">N</span>
          {!sidebarCollapsed && <span className="text-lg font-bold tracking-tight text-slate-900">NovaCRM</span>}
        </div>
        <nav className="flex-1 space-y-1 px-2 pt-2">
          {nav.filter((n) => !n.roles || (user && n.roles.includes(user.role))).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} title={sidebarCollapsed ? n.label : undefined}
              className={({ isActive }) => cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                sidebarCollapsed && 'justify-center px-0',
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}>
              <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {!sidebarCollapsed && n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn('m-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-100', sidebarCollapsed && 'justify-center px-0')}>
          {sidebarCollapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <><PanelLeftClose className="h-[18px] w-[18px]" /> Collapse</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
          <form onSubmit={onSearch} className="relative w-full max-w-xs">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contacts…"
              aria-label="Search"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm transition-colors placeholder:text-slate-400 focus:border-brand-500 focus:bg-white" />
          </form>

          <div className="flex items-center gap-2">
            <Menu label="New" triggerClassName="h-9 bg-brand-600 px-3 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
              trigger={() => <><Plus className="h-4 w-4" /> New <ChevronDown className="h-3.5 w-3.5 opacity-70" /></>}>
              {quickCreate.map((item) => (
                <MenuItem key={item.to} icon={<item.icon />} onSelect={() => navigate(item.to)}>{item.label}</MenuItem>
              ))}
            </Menu>

            <Menu label={user?.fullName ? `User menu ${user.fullName}` : 'User menu'} triggerClassName="p-1.5"
              trigger={() => (
                <>
                  <Avatar name={user?.fullName ?? '?'} src={user?.avatarUrl} size={28} />
                  <span className="hidden text-sm font-medium sm:block">{user?.fullName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </>
              )}>
              <div className="border-b border-slate-100 px-3 py-2.5">
                <div className="text-sm font-medium text-slate-900">{user?.fullName}</div>
                <div className="text-xs text-slate-500">{user?.email}</div>
                <div className="mt-1.5"><Badge tone="indigo">{user?.role}</Badge></div>
              </div>
              <MenuItem icon={<LogOut />} onSelect={onLogout}>Logout</MenuItem>
            </Menu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}
