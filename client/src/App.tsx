import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { useBootstrapAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { Spinner } from '@/components/ui/Spinner';
import { ToastViewport } from '@/components/ui/Toast';
import { DashboardPage } from '@/features/reports/DashboardPage';
import { ContactList } from '@/features/contacts/ContactList';
import { ContactDetail } from '@/features/contacts/ContactDetail';
import { CompanyList } from '@/features/companies/CompanyList';
import { CompanyDetail } from '@/features/companies/CompanyDetail';
import { PipelineView } from '@/features/deals/PipelineView';
import { TaskList } from '@/features/tasks/TaskList';
import { AdminPage } from '@/features/admin/AdminPage';

export function App() {
  const ready = useBootstrapAuth();
  useSocket();
  if (!ready) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
  return (
    <BrowserRouter>
      <ToastViewport />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="contacts" element={<ContactList />} />
          <Route path="contacts/:id" element={<ContactDetail />} />
          <Route path="companies" element={<CompanyList />} />
          <Route path="companies/:id" element={<CompanyDetail />} />
          <Route path="deals" element={<PipelineView />} />
          <Route path="tasks" element={<TaskList />} />
          <Route path="reports" element={<DashboardPage />} />
          <Route path="admin/*" element={<ProtectedRoute roles={['ADMIN']}><AdminPage /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
