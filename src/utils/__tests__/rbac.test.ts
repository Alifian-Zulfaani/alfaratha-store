// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  canRoleAccessPath,
  getDefaultRouteForRole,
  getRoleCapabilities,
} from '../rbac';

describe('rbac utilities', () => {
  it('enforces strict capability boundaries per role and defaults unknown roles to Kasir', () => {
    expect(getRoleCapabilities('Supervisor')).toEqual({
      canViewDashboard: true,
      canViewFinancials: true,
      canManageInventory: true,
      canDeleteInventory: true,
      canManageCms: true,
      canUsePos: true,
    });

    expect(getRoleCapabilities('Admin Gudang')).toEqual({
      canViewDashboard: false,
      canViewFinancials: false,
      canManageInventory: true,
      canDeleteInventory: false,
      canManageCms: false,
      canUsePos: true,
    });

    expect(getRoleCapabilities('Kasir')).toEqual({
      canViewDashboard: false,
      canViewFinancials: false,
      canManageInventory: false,
      canDeleteInventory: false,
      canManageCms: false,
      canUsePos: true,
    });

    expect(getRoleCapabilities(undefined)).toEqual(getRoleCapabilities('Kasir'));
    expect(getRoleCapabilities(null)).toEqual(getRoleCapabilities('Kasir'));
  });

  it('resolves role default landing routes', () => {
    expect(getDefaultRouteForRole('Supervisor')).toBe('/admin/dashboard');
    expect(getDefaultRouteForRole('Admin Gudang')).toBe('/admin/inventory');
    expect(getDefaultRouteForRole('Kasir')).toBe('/admin/pos');
    expect(getDefaultRouteForRole(null)).toBe('/admin/pos');
  });

  it('controls route access matrix properly', () => {
    expect(canRoleAccessPath(null, '/admin/pos')).toBe(false);
    expect(canRoleAccessPath('Kasir', '/admin/pos')).toBe(true);
    expect(canRoleAccessPath('Kasir', '/admin/transactions')).toBe(true);
    expect(canRoleAccessPath('Kasir', '/admin/inventory')).toBe(false);
    expect(canRoleAccessPath('Kasir', '/admin/dashboard')).toBe(false);
    expect(canRoleAccessPath('Kasir', '/admin/cms')).toBe(false);

    expect(canRoleAccessPath('Admin Gudang', '/admin/inventory')).toBe(true);
    expect(canRoleAccessPath('Admin Gudang', '/admin/cms')).toBe(false);

    expect(canRoleAccessPath('Supervisor', '/admin/cms')).toBe(true);
    expect(canRoleAccessPath('Supervisor', '/admin/dashboard')).toBe(true);
    expect(canRoleAccessPath('Supervisor', '/admin/profile')).toBe(true);
  });
});
