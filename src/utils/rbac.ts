import { StaffRole } from '../types';

export interface RoleCapabilities {
  canViewDashboard: boolean;
  canViewFinancials: boolean;
  canManageInventory: boolean;
  canDeleteInventory: boolean;
  canManageCms: boolean;
  canUsePos: boolean;
}

export const ROLE_CAPABILITIES: Record<StaffRole, RoleCapabilities> = {
  Supervisor: {
    canViewDashboard: true,
    canViewFinancials: true,
    canManageInventory: true,
    canDeleteInventory: true,
    canManageCms: true,
    canUsePos: true,
  },
  'Admin Gudang': {
    canViewDashboard: false,
    canViewFinancials: false,
    canManageInventory: true,
    canDeleteInventory: false,
    canManageCms: false,
    canUsePos: true,
  },
  Kasir: {
    canViewDashboard: false,
    canViewFinancials: false,
    canManageInventory: false,
    canDeleteInventory: false,
    canManageCms: false,
    canUsePos: true,
  },
};

export const ROUTE_ALLOWED_ROLES: Record<string, readonly StaffRole[]> = {
  '/admin/dashboard': ['Supervisor'],
  '/admin/pos': ['Kasir', 'Admin Gudang', 'Supervisor'],
  '/admin/inventory': ['Admin Gudang', 'Supervisor'],
  '/admin/transactions': ['Kasir', 'Admin Gudang', 'Supervisor'],
  '/admin/cms': ['Supervisor'],
  '/admin/profile': ['Kasir', 'Admin Gudang', 'Supervisor'],
};

export function getRoleCapabilities(role: StaffRole | undefined | null): RoleCapabilities {
  if (!role) {
    return ROLE_CAPABILITIES.Kasir;
  }
  return ROLE_CAPABILITIES[role];
}

export function getDefaultRouteForRole(role: StaffRole | undefined | null): string {
  if (role === 'Supervisor') return '/admin/dashboard';
  if (role === 'Admin Gudang') return '/admin/inventory';
  return '/admin/pos';
}

export function canRoleAccessPath(role: StaffRole | undefined | null, pathname: string): boolean {
  if (!role) return false;
  const allowed = ROUTE_ALLOWED_ROLES[pathname];
  if (!allowed) return true;
  return allowed.includes(role);
}
