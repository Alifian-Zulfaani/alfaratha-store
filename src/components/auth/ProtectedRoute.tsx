import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { StaffRole } from '../../types';
import { getDefaultRouteForRole } from '../../utils/rbac';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: readonly StaffRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { currentUser, isAuthLoading, ensureAuthSession } = useStore();
  const location = useLocation();

  useEffect(() => {
    void ensureAuthSession();
  }, [ensureAuthSession]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E2E8E5] px-6 py-4 text-xs font-semibold text-[#52605A] shadow-sm">
          Memverifikasi sesi staff Alfaratha...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
  }

  return <>{children}</>;
};
