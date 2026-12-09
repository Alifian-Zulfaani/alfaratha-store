// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  fetchAllPaginated,
  fetchAllSupabaseRange,
  SUPABASE_PAGE_SIZE,
} from '../supabasePagination';
import { isMissingRpcError, mapSkuConstraintError } from '../supabaseErrors';

vi.mock('../../lib/supabase', () => ({
  supabase: {},
}));

describe('supabasePagination', () => {
  it('fetches multiple pages when first page fills SUPABASE_PAGE_SIZE and deduplicates IDs', async () => {
    const page1 = Array.from({ length: SUPABASE_PAGE_SIZE }, (_, idx) => ({
      id: `row-${idx}`,
    }));
    const page2 = [{ id: 'row-0' }, { id: 'row-1000' }, { id: 'row-1001' }];

    const fetcher = vi
      .fn<(from: number, to: number, limit: number) => Promise<{ id: string }[]>>()
      .mockResolvedValueOnce(page1)
      .mockResolvedValueOnce(page2);

    const rows = await fetchAllPaginated(fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenNthCalledWith(1, 0, SUPABASE_PAGE_SIZE - 1, SUPABASE_PAGE_SIZE);
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      SUPABASE_PAGE_SIZE,
      SUPABASE_PAGE_SIZE * 2 - 1,
      SUPABASE_PAGE_SIZE
    );
    expect(rows).toHaveLength(SUPABASE_PAGE_SIZE + 2);
  });

  it('throws error message from Supabase range responses', async () => {
    await expect(
      fetchAllSupabaseRange(async () => ({
        data: null,
        error: { message: 'RLS denied' },
      }))
    ).rejects.toThrow('RLS denied');
  });
});

describe('supabaseErrors & staff helpers', () => {
  it('detects missing RPC error codes and messages accurately', () => {
    expect(isMissingRpcError({ code: 'PGRST202' })).toBe(true);
    expect(isMissingRpcError({ code: '42883' })).toBe(true);
    expect(
      isMissingRpcError({ message: 'Could not find the function public.foo in schema cache' })
    ).toBe(true);
    expect(isMissingRpcError({ code: '23505', message: 'duplicate key' })).toBe(false);
    expect(isMissingRpcError(null)).toBe(false);
  });

  it('maps product_variants_sku_key constraint violation into friendly Indonesian error', () => {
    expect(
      mapSkuConstraintError('duplicate key violates unique constraint "product_variants_sku_key"', ' ajw-500 ', ' varian lain')
    ).toBe('Kode SKU "AJW-500" sudah digunakan varian lain.');
    expect(mapSkuConstraintError('timeout error', 'ajw-500')).toBe('timeout error');
  });

  it('resolves staff identifier into @alfaratha.store email when domain is omitted', async () => {
    const { resolveStaffEmail } = await import('../staffApi');
    expect(resolveStaffEmail('  Kasir01 ')).toBe('kasir01@alfaratha.store');
    expect(resolveStaffEmail('Owner@Alfaratha.Store')).toBe('owner@alfaratha.store');
    expect(resolveStaffEmail('   ')).toBe('');
  });
});
