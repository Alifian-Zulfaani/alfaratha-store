import { PaymentMethod, ProductCategory } from '../types';

export type RetailProductCategory = Exclude<ProductCategory, 'all'>;

export const PRODUCT_CATEGORY_LABELS: Record<RetailProductCategory, string> = {
  kurma: 'Kurma Premium',
  'kismis-kacang': 'Kacang & Kismis',
  'cokelat-gift': 'Cokelat & Suvenir',
  'zamzam-herbal': 'Air Zamzam & Herbal',
  paket: 'Paket Oleh-Oleh',
};

export const PRODUCT_CATEGORY_OPTIONS: readonly {
  key: RetailProductCategory;
  label: string;
}[] = (Object.keys(PRODUCT_CATEGORY_LABELS) as RetailProductCategory[]).map((key) => ({
  key,
  label: PRODUCT_CATEGORY_LABELS[key],
}));

export const CATALOG_FILTER_CATEGORIES: readonly {
  key: ProductCategory;
  label: string;
}[] = [
  { key: 'all', label: 'Semua Produk' },
  ...PRODUCT_CATEGORY_OPTIONS.filter((opt) => opt.key !== 'paket'),
];

export const POS_FILTER_CATEGORIES: readonly {
  key: ProductCategory;
  label: string;
}[] = [{ key: 'all', label: 'Semua Produk' }, ...PRODUCT_CATEGORY_OPTIONS];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai / Cash',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  edc: 'Debit EDC',
};

export const PAYMENT_SHORT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer',
  edc: 'Debit EDC',
};

export const PAYMENT_RECEIPT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai / Cash',
  qris: 'QRIS Dinamis',
  transfer: 'Transfer Bank',
  edc: 'Debit EDC',
};

export const PAYMENT_METHOD_OPTIONS: readonly {
  key: PaymentMethod;
  label: string;
}[] = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((key) => ({
  key,
  label: PAYMENT_METHOD_LABELS[key],
}));
