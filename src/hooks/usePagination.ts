import { useCallback, useMemo, useState } from 'react';

export interface PaginationSlice<T> {
  totalPages: number;
  safeCurrentPage: number;
  paginatedItems: readonly T[];
  displayStart: number;
  displayEnd: number;
}

/**
 * Pure pagination helper usable both inside hooks and in controlled views
 * that receive `currentPage` and `pageSize` from parent state.
 */
export function computePaginationSlice<T>(
  items: readonly T[],
  currentPage: number,
  pageSize: number
): PaginationSlice<T> {
  const totalPages = pageSize <= 0 ? 1 : Math.max(1, Math.ceil(items.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedItems =
    pageSize <= 0
      ? items
      : items.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize);

  const effectiveSize = pageSize <= 0 ? items.length : pageSize;
  const displayStart =
    items.length === 0 ? 0 : (safeCurrentPage - 1) * effectiveSize + 1;
  const displayEnd =
    pageSize <= 0 ? items.length : Math.min(items.length, safeCurrentPage * pageSize);

  return {
    totalPages,
    safeCurrentPage,
    paginatedItems,
    displayStart,
    displayEnd,
  };
}

/**
 * Reusable stateful pagination hook matching `TablePagination` props.
 */
export function usePagination<T>(items: readonly T[], initialPageSize = 10) {
  const [pageSize, setPageSizeState] = useState<number>(initialPageSize);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setCurrentPage(1);
  }, []);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const slice = useMemo(
    () => computePaginationSlice(items, currentPage, pageSize),
    [items, currentPage, pageSize]
  );

  return {
    ...slice,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    resetPage,
  };
}
