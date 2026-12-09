export const SUPABASE_PAGE_SIZE = 1000;
export const MAX_FETCH_PAGES = 100;

/**
 * Fetches all paginated rows from any offset/limit source (PostgREST or Supabase JS)
 * with ID deduplication and early exit when a page returns fewer than SUPABASE_PAGE_SIZE rows.
 * Intentionally free of Supabase client imports so public storefront fetches stay lean.
 */
export async function fetchAllPaginated<Row extends { id: string }>(
  fetchPage: (from: number, to: number, limit: number) => Promise<Row[]>
): Promise<Row[]> {
  const collected: Row[] = [];
  const seenIds = new Set<string>();

  for (let page = 0; page < MAX_FETCH_PAGES; page++) {
    const from = page * SUPABASE_PAGE_SIZE;
    const to = from + SUPABASE_PAGE_SIZE - 1;
    const rows = await fetchPage(from, to, SUPABASE_PAGE_SIZE);

    for (const row of rows) {
      if (!seenIds.has(row.id)) {
        seenIds.add(row.id);
        collected.push(row);
      }
    }

    if (rows.length < SUPABASE_PAGE_SIZE) {
      break;
    }
  }

  return collected;
}

/**
 * Wraps Supabase `.range(from, to)` queries into `fetchAllPaginated` and throws cleanly on error.
 */
export async function fetchAllSupabaseRange<Row extends { id: string }>(
  fetchRange: (
    from: number,
    to: number
  ) => Promise<{ data: Row[] | null; error: { message: string } | null }>
): Promise<Row[]> {
  return fetchAllPaginated(async (from, to) => {
    const { data, error } = await fetchRange(from, to);
    if (error) {
      throw new Error(error.message);
    }
    return data || [];
  });
}
