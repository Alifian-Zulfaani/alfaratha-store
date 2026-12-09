import { getSupabaseEnv } from '../lib/supabaseEnv';
import { fetchAllPaginated } from './supabasePagination';
import {
  CmsFaqItem,
  CmsPackageBundle,
  CmsTestimonial,
  NormalizedProduct,
  SiteContentBundle,
} from '../types';
import {
  DbProductRow,
  mapProductRow,
  PUBLIC_VARIANT_COLUMNS,
} from '../utils/catalogMappers';
import {
  buildSiteContentBundle,
  DbFaqRow,
  DbPackageBundleRow,
  DbSiteContentRow,
  DbTestimonialRow,
  mapFaqRow,
  mapPackageBundleRow,
  mapTestimonialRow,
} from '../utils/cmsMappers';

async function fetchRestJson<T>(pathAndQuery: string): Promise<T> {
  const { url, publishableKey } = getSupabaseEnv();
  const response = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
    method: 'GET',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload?.message) message = payload.message;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export async function fetchPublicProducts(): Promise<NormalizedProduct[]> {
  const selectParam = encodeURIComponent(`*,product_variants(${PUBLIC_VARIANT_COLUMNS})`);

  const collected = await fetchAllPaginated<DbProductRow>((from, _to, limit) =>
    fetchRestJson<DbProductRow[]>(
      `products?select=${selectParam}&order=sort_order.asc,created_at.desc,id.asc&offset=${from}&limit=${limit}`
    )
  );

  return collected.map(mapProductRow);
}

export async function fetchPublicCmsBundle(): Promise<{
  packageBundles: CmsPackageBundle[];
  testimonials: CmsTestimonial[];
  faqs: CmsFaqItem[];
  siteContent: SiteContentBundle;
}> {
  const [bundleRows, testimonialRows, faqRows, siteRows] = await Promise.all([
    fetchRestJson<DbPackageBundleRow[]>(
      'package_bundles?select=*&order=sort_order.asc,created_at.asc'
    ),
    fetchRestJson<DbTestimonialRow[]>(
      'testimonials?select=*&order=sort_order.asc,created_at.asc'
    ),
    fetchRestJson<DbFaqRow[]>(
      'faqs?select=*&order=sort_order.asc,created_at.asc'
    ),
    fetchRestJson<DbSiteContentRow[]>('site_contents?select=id,content'),
  ]);

  return {
    packageBundles: bundleRows.map(mapPackageBundleRow),
    testimonials: testimonialRows.map(mapTestimonialRow),
    faqs: faqRows.map(mapFaqRow),
    siteContent: buildSiteContentBundle(siteRows),
  };
}
