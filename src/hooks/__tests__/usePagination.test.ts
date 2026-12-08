import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { computePaginationSlice, usePagination } from '../usePagination';

describe('computePaginationSlice', () => {
  const items = Array.from({ length: 25 }, (_, idx) => `item-${idx + 1}`);

  it('slices the requested page and computes display ranges accurately', () => {
    const page1 = computePaginationSlice(items, 1, 10);
    expect(page1.totalPages).toBe(3);
    expect(page1.safeCurrentPage).toBe(1);
    expect(page1.displayStart).toBe(1);
    expect(page1.displayEnd).toBe(10);
    expect(page1.paginatedItems).toHaveLength(10);
    expect(page1.paginatedItems[0]).toBe('item-1');

    const page3 = computePaginationSlice(items, 3, 10);
    expect(page3.safeCurrentPage).toBe(3);
    expect(page3.displayStart).toBe(21);
    expect(page3.displayEnd).toBe(25);
    expect(page3.paginatedItems).toHaveLength(5);
  });

  it('clamps out-of-range page numbers and handles empty arrays', () => {
    const clampedHigh = computePaginationSlice(items, 99, 10);
    expect(clampedHigh.safeCurrentPage).toBe(3);
    expect(clampedHigh.displayEnd).toBe(25);

    const clampedLow = computePaginationSlice(items, -5, 10);
    expect(clampedLow.safeCurrentPage).toBe(1);

    const empty = computePaginationSlice([], 1, 10);
    expect(empty.totalPages).toBe(1);
    expect(empty.displayStart).toBe(0);
    expect(empty.displayEnd).toBe(0);
    expect(empty.paginatedItems).toEqual([]);
  });

  it('shows all items when pageSize <= 0', () => {
    const showAll = computePaginationSlice(items, 2, 0);
    expect(showAll.totalPages).toBe(1);
    expect(showAll.safeCurrentPage).toBe(1);
    expect(showAll.displayStart).toBe(1);
    expect(showAll.displayEnd).toBe(25);
    expect(showAll.paginatedItems).toHaveLength(25);
  });
});

describe('usePagination hook', () => {
  const items = Array.from({ length: 23 }, (_, idx) => idx + 1);

  it('changes page, resets page on setPageSize, and supports resetPage', () => {
    const { result } = renderHook(() => usePagination(items, 10));

    expect(result.current.safeCurrentPage).toBe(1);
    expect(result.current.totalPages).toBe(3);

    act(() => {
      result.current.setCurrentPage(3);
    });
    expect(result.current.safeCurrentPage).toBe(3);
    expect(result.current.paginatedItems).toEqual([21, 22, 23]);

    act(() => {
      result.current.setPageSize(5);
    });
    expect(result.current.pageSize).toBe(5);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalPages).toBe(5);

    act(() => {
      result.current.setCurrentPage(4);
    });
    expect(result.current.currentPage).toBe(4);

    act(() => {
      result.current.resetPage();
    });
    expect(result.current.currentPage).toBe(1);
  });
});
