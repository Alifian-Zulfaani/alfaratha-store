import { useCallback, useEffect, useRef } from 'react';
import { StaffRole } from '../types';

const loadSupabaseClient = () => import('../lib/supabase');

interface UseStoreRealtimeOptions {
  currentUserId: string | null;
  currentUserRole: StaffRole | null;
  refreshProducts: (includeCostPrice?: boolean) => Promise<void>;
  refreshCmsContent: () => Promise<void>;
  refreshAdminRecords: (
    includeCostPrice?: boolean,
    includeStockLogs?: boolean
  ) => Promise<void>;
}

/**
 * Manages the `alfaratha-realtime-sync` Supabase Postgres changes subscription
 * with 280ms debounced scope batching and mutation suppression.
 * Subscribes immediately for authenticated staff, or after 12s idle for storefront visitors.
 */
export function useStoreRealtime({
  currentUserId,
  currentUserRole,
  refreshProducts,
  refreshCmsContent,
  refreshAdminRecords,
}: UseStoreRealtimeOptions): {
  suppressAndResetRealtimeQueue: () => void;
} {
  const realtimeTimerRef = useRef<number | null>(null);
  const pendingRealtimeScopesRef = useRef({ catalog: false, cms: false, admin: false });
  const suppressRealtimeUntilRef = useRef<number>(0);

  const isSupervisorRef = useRef<boolean>(false);
  isSupervisorRef.current = currentUserRole === 'Supervisor';

  const suppressAndResetRealtimeQueue = useCallback(() => {
    suppressRealtimeUntilRef.current = Date.now() + 1800;
    pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
    if (realtimeTimerRef.current) {
      window.clearTimeout(realtimeTimerRef.current);
      realtimeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeChannel: { unsubscribe?: () => unknown } | null = null;
    let removeRealtimeChannel: ((ch: unknown) => Promise<unknown>) | null = null;
    let idleTimeoutId: number | null = null;

    const attachRealtime = async () => {
      const { supabase } = await loadSupabaseClient();
      if (cancelled) return;

      const triggerSync = (scope: 'catalog' | 'cms' | 'admin') => {
        if (Date.now() < suppressRealtimeUntilRef.current) {
          return;
        }
        pendingRealtimeScopesRef.current[scope] = true;
        if (realtimeTimerRef.current) {
          window.clearTimeout(realtimeTimerRef.current);
        }
        realtimeTimerRef.current = window.setTimeout(() => {
          const scopes = { ...pendingRealtimeScopesRef.current };
          pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
          realtimeTimerRef.current = null;

          if (scopes.admin) {
            void refreshProducts(isSupervisorRef.current);
            if (currentUserId) {
              void refreshAdminRecords(
                currentUserRole === 'Supervisor',
                currentUserRole === 'Supervisor' || currentUserRole === 'Admin Gudang'
              );
            }
          } else if (scopes.catalog) {
            void refreshProducts(isSupervisorRef.current);
          }

          if (scopes.cms) {
            void refreshCmsContent();
          }
        }, 280);
      };

      const channel = supabase
        .channel('alfaratha-realtime-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () =>
          triggerSync('catalog')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'product_variants' }, () =>
          triggerSync('catalog')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'package_bundles' }, () =>
          triggerSync('cms')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'testimonials' }, () =>
          triggerSync('cms')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'faqs' }, () =>
          triggerSync('cms')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_contents' }, () =>
          triggerSync('cms')
        );

      if (currentUserId) {
        channel
          .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () =>
            triggerSync('admin')
          )
          .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_logs' }, () =>
            triggerSync('admin')
          );
      }

      channel.subscribe();
      activeChannel = channel;
      removeRealtimeChannel = (ch) =>
        supabase.removeChannel(ch as Parameters<typeof supabase.removeChannel>[0]);
    };

    if (currentUserId) {
      void attachRealtime();
    } else if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      idleTimeoutId = window.setTimeout(() => {
        if (!cancelled && window.location.pathname !== '/login') {
          void attachRealtime();
        }
      }, 12000);
    }

    return () => {
      cancelled = true;
      if (idleTimeoutId !== null) {
        window.clearTimeout(idleTimeoutId);
      }
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current);
        realtimeTimerRef.current = null;
      }
      pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
      if (activeChannel && removeRealtimeChannel) {
        void removeRealtimeChannel(activeChannel);
      }
    };
  }, [currentUserId, currentUserRole, refreshProducts, refreshCmsContent, refreshAdminRecords]);

  return { suppressAndResetRealtimeQueue };
}
