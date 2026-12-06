import { DEFAULT_SITE_CONTENT } from '../data/cmsDefaults';
import {
  CmsFaqItem,
  CmsPackageBundle,
  CmsTestimonial,
  SiteContentBundle,
  SiteSectionKey,
} from '../types';

export interface DbPackageBundleRow {
  id: string;
  name: string;
  subtitle: string;
  box_description: string;
  single_price: number;
  bulk_price: number;
  min_bulk_units: number;
  is_popular: boolean;
  items: string[] | null;
  bonuses: string[] | null;
  target_audience: string;
  is_active: boolean;
  sort_order: number;
}

export interface DbTestimonialRow {
  id: string;
  author: string;
  role: string;
  city: string;
  rating: number;
  content: string;
  purchased_product: string;
  initials: string;
  is_published: boolean;
  sort_order: number;
}

export interface DbFaqRow {
  id: string;
  question: string;
  answer: string;
  badge: string | null;
  is_published: boolean;
  sort_order: number;
}

export interface DbSiteContentRow {
  id: string;
  content: Record<string, unknown>;
}

export function mapPackageBundleRow(row: DbPackageBundleRow): CmsPackageBundle {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    boxDescription: row.box_description,
    singlePrice: row.single_price,
    bulkPrice: row.bulk_price,
    minBulkUnits: row.min_bulk_units,
    isPopular: row.is_popular,
    items: row.items ?? [],
    bonuses: row.bonuses ?? [],
    targetAudience: row.target_audience,
    isActive: row.is_active,
    sortOrder: row.sort_order,
  };
}

export function mapTestimonialRow(row: DbTestimonialRow): CmsTestimonial {
  return {
    id: row.id,
    author: row.author,
    role: row.role,
    city: row.city,
    rating: row.rating,
    content: row.content,
    purchasedProduct: row.purchased_product,
    initials: row.initials,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
  };
}

export function mapFaqRow(row: DbFaqRow): CmsFaqItem {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    badge: row.badge ?? undefined,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
  };
}

export function buildSiteContentBundle(rows: DbSiteContentRow[]): SiteContentBundle {
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    byKey.set(row.id, row.content || {});
  }

  const mergeSection = <K extends SiteSectionKey>(key: K): SiteContentBundle[K] => {
    const raw = byKey.get(key);
    if (!raw) return DEFAULT_SITE_CONTENT[key];
    return {
      ...DEFAULT_SITE_CONTENT[key],
      ...raw,
    } as SiteContentBundle[K];
  };

  return {
    general: mergeSection('general'),
    hero: mergeSection('hero'),
    trustMetrics: mergeSection('trustMetrics'),
    bentoAdvantages: mergeSection('bentoAdvantages'),
    orderSteps: mergeSection('orderSteps'),
    finalCta: mergeSection('finalCta'),
    catalogHeaders: mergeSection('catalogHeaders'),
  };
}
