// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONTENT } from '../../data/cmsDefaults';
import { mapProductRow } from '../catalogMappers';
import {
  buildSiteContentBundle,
  mapFaqRow,
  mapPackageBundleRow,
  mapTestimonialRow,
} from '../cmsMappers';

describe('catalogMappers', () => {
  it('sorts product variants by sort_order and defaults nullable fields safely', () => {
    const product = mapProductRow({
      id: 'prod-1',
      name: 'Kurma Ajwa',
      category: 'kurma',
      origin: 'Madinah',
      description: 'Kurma nabi pilihan.',
      badge: null,
      badge_text: null,
      image_url: '/images/ajwa.webp',
      default_variant_index: 0,
      features: null,
      rating: '4.9',
      reviews_count: 120,
      sort_order: 1,
      product_variants: [
        {
          id: 'var-2',
          product_id: 'prod-1',
          sku: 'AJW-500',
          label: '500g',
          price: 180_000,
          cost_price: null,
          original_price: 200_000,
          stock: 10,
          min_stock: 3,
          storage_location: 'Etalase Toko',
          expired_date: '2027-08-30',
          is_grosir_fixed: null,
          sort_order: 2,
        },
        {
          id: 'var-1',
          product_id: 'prod-1',
          sku: 'AJW-250',
          label: '250g',
          price: 95_000,
          cost_price: 60_000,
          original_price: null,
          stock: 0,
          min_stock: 5,
          storage_location: 'Etalase Toko',
          expired_date: '2027-08-30',
          is_grosir_fixed: true,
          sort_order: 1,
        },
      ],
    });

    expect(product.rating).toBe(4.9);
    expect(product.features).toEqual([]);
    expect(product.badge).toBeUndefined();
    expect(product.variants.map((v) => v.sku)).toEqual(['AJW-250', 'AJW-500']);
    expect(product.variants[0]).toMatchObject({
      costPrice: 60_000,
      inStock: false,
      isGrosirFixed: true,
    });
    expect(product.variants[1]).toMatchObject({
      costPrice: 0,
      originalPrice: 200_000,
      inStock: true,
      isGrosirFixed: false,
    });
  });
});

describe('cmsMappers', () => {
  it('maps package bundle, testimonial, and FAQ rows consistently', () => {
    const pkg = mapPackageBundleRow({
      id: 'pkg-1',
      name: 'Paket Mabrur',
      subtitle: 'Hemat Rombongan',
      box_description: 'Dus rapi isi 4 item',
      single_price: 65_000,
      bulk_price: 52_000,
      min_bulk_units: 20,
      is_popular: true,
      items: null,
      bonuses: ['Kartu Ucapan'],
      target_audience: 'Jamaah Umroh',
      is_active: true,
      sort_order: 1,
    });
    expect(pkg.items).toEqual([]);
    expect(pkg.bonuses).toEqual(['Kartu Ucapan']);
    expect(pkg.bulkPrice).toBe(52_000);

    const rev = mapTestimonialRow({
      id: 'rev-1',
      author: 'H. Ahmad',
      role: 'Pembimbing KBIH',
      city: 'Solo',
      rating: 5,
      content: 'Kurma lembut dan pengemasan rapi.',
      purchased_product: 'Paket Mabrur',
      initials: 'HA',
      is_published: true,
      sort_order: 0,
    });
    expect(rev.purchasedProduct).toBe('Paket Mabrur');

    const faq = mapFaqRow({
      id: 'faq-1',
      question: 'Bisa kirim ke luar kota?',
      answer: 'Bisa, ekspedisi aman setiap hari.',
      badge: null,
      is_published: true,
      sort_order: 2,
    });
    expect(faq.badge).toBeUndefined();
    expect(faq.isPublished).toBe(true);
  });

  it('merges sparse DB site_contents rows over DEFAULT_SITE_CONTENT defaults', () => {
    const bundle = buildSiteContentBundle([
      {
        id: 'general',
        content: {
          storeName: 'Alfaratha Klaten',
          whatsappNumber: '628111111111',
        },
      },
    ]);

    expect(bundle.general.storeName).toBe('Alfaratha Klaten');
    expect(bundle.general.whatsappNumber).toBe('628111111111');
    expect(bundle.general.operatingHours).toBe(DEFAULT_SITE_CONTENT.general.operatingHours);
    expect(bundle.hero).toEqual(DEFAULT_SITE_CONTENT.hero);
  });
});
