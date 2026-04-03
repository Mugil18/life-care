// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RecordFormPage from './pages/RecordFormPage';
import RecordDetailPage from './pages/RecordDetailPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import UserManagementPage from './pages/UserManagementPage';
import DynamicRecordForm from './pages/DynamicRecordForm';

function DashboardRedirect() {
    const { user, userRole, logout } = useAuth();
    const isMaster = userRole === 'master_admin' || userRole === 'admin' || user?.email === 'ask4coders@gmail.com';
    if (isMaster) return <Navigate to="/dashboard/company" replace />;
    let modules = [];
    try { modules = typeof user?.module_access === 'string' ? JSON.parse(user.module_access) : (user?.module_access || []); } catch(e){}
    if (modules.length > 0) return <Navigate to={`/dashboard/${modules[0]}`} replace />;
    return (
        <div className="p-8">
            <h1 className="text-xl font-bold text-red-500">Access Denied</h1>
            <p className="mb-4">You do not have access to any modules. Contact an admin.</p>
            <button onClick={() => { logout(); window.location.href = '/login'; }} className="px-4 py-2 bg-slate-900 text-white rounded">Log Out</button>
        </div>
    );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>}
      />
      <Route
        path="/dashboard/:module"
        element={
          <ProtectedRoute>
            <Layout>
              <DashboardPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/records/company/new"
        element={
          <ProtectedRoute>
            <Layout>
              <RecordFormPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/records/:module/new"
        element={
          <ProtectedRoute>
            <Layout>
              <DynamicRecordForm />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/records/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <RecordDetailPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/records/:id/edit"
        element={
          <ProtectedRoute>
            <Layout>
              <RecordFormPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <Layout>
              <ReportsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Layout>
              <SettingsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <Layout>
              <UserManagementPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
