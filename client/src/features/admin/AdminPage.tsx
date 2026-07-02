import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import { UsersAdminPage } from './UsersAdminPage';
import { CustomFieldsPage } from './CustomFieldsPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/new-user', label: 'New user' },
  { to: '/admin/custom-fields', label: 'Custom fields' },
];

export function AdminPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Admin" description="Manage users, roles and custom fields." />
      <nav className="flex gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to}
            className={({ isActive }) => cn(
              '-mb-px rounded-t-lg border-b-2 px-3.5 py-2 text-sm font-medium transition-colors',
              isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700',
            )}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="users" replace />} />
        <Route path="users" element={<UsersAdminPage />} />
        <Route path="new-user" element={<RegisterPage />} />
        <Route path="custom-fields" element={<CustomFieldsPage />} />
      </Routes>
    </div>
  );
}
