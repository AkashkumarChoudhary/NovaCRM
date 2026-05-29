import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import { UsersAdminPage } from './UsersAdminPage';
import { CustomFieldsPage } from './CustomFieldsPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/new-user', label: 'New user' },
  { to: '/admin/custom-fields', label: 'Custom fields' },
];

export function AdminPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <nav className="flex gap-2 border-b">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to}
            className={({ isActive }) => cn('px-3 py-2 text-sm font-medium', isActive ? 'border-b-2 border-brand-600 text-brand-700' : 'text-slate-500')}>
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
