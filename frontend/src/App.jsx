import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ClientsPage from './pages/ClientsPage';
import ClientFormPage from './pages/ClientFormPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectFormPage from './pages/ProjectFormPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import UsersPage from './pages/UsersPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Route */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Routes inside MainLayout */}
            <Route element={<ProtectedRoute allowedRoles={['admin', 'pm', 'developer']} />}>
              <Route element={<MainLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />

                {/* Clients */}
                <Route path="/clients" element={<ClientsPage />} />
                <Route element={<ProtectedRoute allowedRoles={['admin', 'pm']} />}>
                  <Route path="/clients/new" element={<ClientFormPage />} />
                  <Route path="/clients/:id/edit" element={<ClientFormPage />} />
                </Route>

                {/* Projects */}
                <Route path="/projects" element={<ProjectsPage />} />
                <Route element={<ProtectedRoute allowedRoles={['admin', 'pm']} />}>
                  <Route path="/projects/new" element={<ProjectFormPage />} />
                  <Route path="/projects/:id/edit" element={<ProjectFormPage />} />
                </Route>
                <Route path="/projects/:id" element={<ProjectDetailPage />} />

                {/* Users (Admin only) */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/users" element={<UsersPage />} />
                </Route>
              </Route>
            </Route>

            {/* Fallback Redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

