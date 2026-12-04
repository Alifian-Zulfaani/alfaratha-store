import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { LandingPage } from './pages/LandingPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RouteErrorBoundary } from './components/ui/RouteErrorBoundary';
import { useStore } from './context/StoreContext';
import { getDefaultRouteForRole, ROUTE_ALLOWED_ROLES } from './utils/rbac';

// Lazy load internal Auth, POS & Inventory routes so public Landing Page bundle stays minimal
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const AdminLayout = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const DashboardPage = lazy(() =>
  import('./pages/admin/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const PosTerminalPage = lazy(() =>
  import('./pages/admin/PosTerminalPage').then((m) => ({ default: m.PosTerminalPage }))
);
const InventoryPage = lazy(() =>
  import('./pages/admin/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const TransactionsPage = lazy(() =>
  import('./pages/admin/TransactionsPage').then((m) => ({ default: m.TransactionsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/admin/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const ContentCmsPage = lazy(() =>
  import('./pages/admin/ContentCmsPage').then((m) => ({ default: m.ContentCmsPage }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center text-xs font-medium text-[#52605A]">
    Memuat Alfaratha Workspace...
  </div>
);

const AdminHomeRedirect: React.FC = () => {
  const { currentUser, isAuthLoading } = useStore();
  if (isAuthLoading) {
    return <RouteFallback />;
  }
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <StoreProvider>
        <RouteErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route path="/admin" element={<AdminHomeRedirect />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/dashboard']}>
                <AdminLayout>
                  <DashboardPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/pos"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/pos']}>
                <AdminLayout>
                  <PosTerminalPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/inventory']}>
                <AdminLayout>
                  <InventoryPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/transactions"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/transactions']}>
                <AdminLayout>
                  <TransactionsPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/profile']}>
                <AdminLayout>
                  <ProfilePage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cms"
            element={
              <ProtectedRoute allowedRoles={ROUTE_ALLOWED_ROLES['/admin/cms']}>
                <AdminLayout>
                  <ContentCmsPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
          </Suspense>
        </RouteErrorBoundary>
      </StoreProvider>
    </ToastProvider>
  );
};

export default App;
