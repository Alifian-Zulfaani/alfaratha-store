/**
 * Sanitizes free-form text into a lowercase URL/identifier slug.
 */
export function toSlug(input: string, fallback = 'item', maxLength?: number): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const bounded =
    maxLength && maxLength > 0 ? clean.slice(0, maxLength).replace(/-+$/g, '') : clean;

  return bounded || fallback;
}

/**
 * Builds a deterministic human-readable ID suffixed with the trailing 4 timestamp digits.
 */
export function buildTimedSlugId(
  prefix: string,
  label: string,
  fallback = 'item',
  maxSlugLength?: number
): string {
  const slug = toSlug(label, fallback, maxSlugLength);
  const stamp = Date.now().toString().slice(-4);
  return prefix ? `${prefix}-${slug}-${stamp}` : `${slug}-${stamp}`;
}
