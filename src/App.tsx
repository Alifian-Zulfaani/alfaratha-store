import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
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
  const { currentUser, isAuthLoading, ensureAuthSession } = useStore();
  useEffect(() => {
    void ensureAuthSession();
  }, [ensureAuthSession]);
  if (isAuthLoading) {
    return <RouteFallback />;
  }
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
};

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Alfaratha Store — Kurma Pilihan & Oleh-Oleh Haji Umroh',
  '/login': 'Login Staff — Alfaratha Store',
  '/admin/dashboard': 'Dashboard Keuangan — Alfaratha Store',
  '/admin/pos': 'Kasir POS — Alfaratha Store',
  '/admin/inventory': 'Stok & Inventori — Alfaratha Store',
  '/admin/transactions': 'Riwayat Transaksi — Alfaratha Store',
  '/admin/profile': 'Profil Staff — Alfaratha Store',
  '/admin/cms': 'Konten Etalase CMS — Alfaratha Store',
};

const RouteSeoManager: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const title = ROUTE_TITLES[pathname] || 'Alfaratha Store — Kurma Pilihan & Oleh-Oleh Haji Umroh';
    document.title = title;

    const isInternalRoute = pathname === '/login' || pathname.startsWith('/admin');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute('content', isInternalRoute ? 'noindex, nofollow' : 'index, follow');
    }

    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalHost && pathname === '/') {
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        canonical.setAttribute('href', `${window.location.origin}/`);
      }
      const ogUrl = document.querySelector('meta[property="og:url"]');
      if (ogUrl) {
        ogUrl.setAttribute('content', `${window.location.origin}/`);
      }
    }
  }, [pathname]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <StoreProvider>
        <RouteErrorBoundary>
          <RouteSeoManager />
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
