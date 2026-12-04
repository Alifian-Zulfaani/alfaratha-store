import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  NormalizedProduct,
  NormalizedProductVariant,
  Product,
  ProductCategory,
  StorageLocation,
  TransactionRecord,
  StockLog,
  StockAdjustmentType,
  StaffUser,
  CartItem,
  PricingMode,
  PaymentMethod,
  NewProductInput,
  NewVariantInput,
  CmsPackageBundle,
  CmsTestimonial,
  CmsFaqItem,
  SiteContentBundle,
  SiteSectionKey,
} from '../types';
import { PRODUCTS_DATA } from '../data/products';
import {
  DEFAULT_FAQS,
  DEFAULT_PACKAGE_BUNDLES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TESTIMONIALS,
} from '../data/cmsDefaults';
import { supabase } from '../lib/supabase';
import {
  addProductVariantInDb,
  adjustVariantStockInDb,
  createProductInDb,
  deleteProductInDb,
  deleteProductVariantInDb,
  fetchProductsFromDb,
  fetchStaffProfileById,
  fetchStockLogsFromDb,
  fetchTransactionsFromDb,
  processPosCheckoutInDb,
  resolveStaffEmail,
  updateProductVariantInDb,
  updateStaffProfileInDb,
  voidPosTransactionInDb,
} from '../services/storeApi';
import { deleteStoreImageByUrl, isSupabaseStorageUrl } from '../services/storageApi';
import {
  deleteFaqInDb,
  deletePackageBundleInDb,
  deleteTestimonialInDb,
  fetchFaqsFromDb,
  fetchPackageBundlesFromDb,
  fetchSiteContentFromDb,
  fetchTestimonialsFromDb,
  saveFaqInDb,
  savePackageBundleInDb,
  saveSiteSectionInDb,
  saveTestimonialInDb,
} from '../services/cmsApi';
import { calculatePosPricing } from '../utils/pricing';

const FIXED_GROSIR_VARIANT_IDS = new Set([
  'pkt-barokah-jamaah',
  'pkt-madinah-jamaah',
  'hampers-100pcs',
  'zamzam-botol-100pcs',
  'botol-kosong-100pcs',
  'khalas-10kg',
  'tunis-5kg-algeria',
  'mesir-10kg-golden',
  'mesir-10kg-akram',
]);

const INITIAL_STOCK_PRESETS: Record<string, { stock: number; minStock: number; sku?: string }> = {
  'ajwa-500g': { stock: 42, minStock: 10, sku: 'KRM-AJW-500' },
  'ajwa-1kg': { stock: 24, minStock: 8, sku: 'KRM-AJW-1000' },
  'ajwa-1kg-vip': { stock: 12, minStock: 5, sku: 'KRM-AJW-VIP' },
  'sukari-1kg': { stock: 18, minStock: 10, sku: 'KRM-SKR-1000' },
  'sukari-3kg-hc': { stock: 14, minStock: 5, sku: 'KRM-SKR-3K' },
  'sukari-3kg-super': { stock: 9, minStock: 5, sku: 'KRM-SKR-3KS' },
  'khalas-1kg': { stock: 65, minStock: 15, sku: 'KRM-KHL-1000' },
  'khalas-10kg': { stock: 10, minStock: 4, sku: 'KRM-KHL-10K' },
  'tunis-500g': { stock: 30, minStock: 10, sku: 'KRM-TNS-500' },
  'tunis-1kg': { stock: 22, minStock: 8, sku: 'KRM-TNS-1000' },
  'mesir-1kg': { stock: 48, minStock: 12, sku: 'KRM-MSR-1000' },
  'bam-550g': { stock: 5, minStock: 8, sku: 'KRM-BAM-550' },
  'medjool-500g': { stock: 24, minStock: 8, sku: 'KRM-MDJ-500' },
  'pistachio-500g': { stock: 38, minStock: 10, sku: 'KCG-PST-500' },
  'kismis-1kg': { stock: 29, minStock: 10, sku: 'KCG-KSM-1000' },
  'truffle-1kg-pouch': { stock: 32, minStock: 10, sku: 'CKL-TRF-1000' },
  'sekat-1pcs': { stock: 4, minStock: 10, sku: 'CKL-SKT-01' },
  'hampers-1pcs': { stock: 150, minStock: 30, sku: 'CKL-HMP-01' },
  'hampers-100pcs': { stock: 8, minStock: 3, sku: 'CKL-HMP-100' },
  'zamzam-galon-5l': { stock: 4, minStock: 8, sku: 'ZAM-GLN-005' },
  'zamzam-botol-1pcs': { stock: 350, minStock: 50, sku: 'ZAM-BTL-050' },
  'zamzam-botol-100pcs': { stock: 12, minStock: 4, sku: 'ZAM-BTL-100' },
  'himsalt-500g': { stock: 44, minStock: 10, sku: 'HRB-HMS-500' },
};

function generateSku(productId: string, variantId: string, index: number): string {
  const prefixMap: Record<string, string> = {
    kurma: 'KRM',
    'kismis-kacang': 'KCG',
    'cokelat-gift': 'CKL',
    'zamzam-herbal': 'ZAM',
    paket: 'PKT',
  };
  const code = variantId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  const pPrefix = prefixMap[productId.split('-')[0]] || productId.slice(0, 3).toUpperCase();
  return `${pPrefix}-${code}-${String(index + 1).padStart(2, '0')}`;
}

function inferStorageLocation(
  _category: Exclude<ProductCategory, 'all'>,
  _variantId: string
): StorageLocation {
  return 'Etalase Toko';
}

function buildOptimisticProducts(): NormalizedProduct[] {
  return PRODUCTS_DATA.map((product: Product) => ({
    ...product,
    variants: product.variants.map((v, idx): NormalizedProductVariant => {
      const preset = INITIAL_STOCK_PRESETS[v.id];
      const stock = v.stock ?? preset?.stock ?? 25;
      const minStock = v.minStock ?? preset?.minStock ?? 5;
      return {
        ...v,
        sku: v.sku ?? preset?.sku ?? generateSku(product.id, v.id, idx),
        costPrice: 0,
        stock,
        minStock,
        inStock: stock > 0,
        storageLocation: v.storageLocation ?? inferStorageLocation(product.category, v.id),
        expiredDate: v.expiredDate ?? '2027-08-31',
        isGrosirFixed: Boolean(v.isGrosirFixed) || FIXED_GROSIR_VARIANT_IDS.has(v.id),
      };
    }),
  }));
}

export interface CheckoutPayload {
  items: CartItem[];
  customerName: string;
  customerPhone?: string;
  pricingMode: PricingMode;
  paymentMethod: PaymentMethod;
  cashReceived: number;
  notes?: string;
}

export interface CheckoutResult {
  ok: boolean;
  error?: string;
  transaction?: TransactionRecord;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface StoreContextValue {
  products: NormalizedProduct[];
  transactions: TransactionRecord[];
  stockLogs: StockLog[];
  packageBundles: CmsPackageBundle[];
  testimonials: CmsTestimonial[];
  faqs: CmsFaqItem[];
  siteContent: SiteContentBundle;
  currentUser: StaffUser | null;
  isAuthLoading: boolean;
  isCatalogLoading: boolean;
  isUsingFallbackCatalog: boolean;
  login: (identifier: string, password: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  updateProfile: (updates: { name: string; branch: string }) => Promise<ActionResult>;
  completeCheckout: (payload: CheckoutPayload) => Promise<CheckoutResult>;
  voidTransaction: (transactionId: string, reason: string) => Promise<ActionResult>;
  adjustStock: (
    productId: string,
    variantId: string,
    delta: number,
    type: Exclude<StockAdjustmentType, 'penjualan'>,
    reason: string
  ) => Promise<ActionResult>;
  addProduct: (input: NewProductInput) => Promise<ActionResult>;
  addProductVariant: (input: NewVariantInput) => Promise<ActionResult>;
  updateProductVariant: (
    productId: string,
    variantId: string,
    updates: {
      name: string;
      category: Exclude<ProductCategory, 'all'>;
      origin: string;
      description: string;
      badgeText?: string;
      imageUrl: string;
      variantLabel: string;
      sku: string;
      price: number;
      costPrice: number;
      minStock: number;
      storageLocation: StorageLocation;
      expiredDate: string;
      isGrosirFixed?: boolean;
    }
  ) => Promise<ActionResult>;
  deleteProductVariant: (productId: string, variantId: string) => Promise<ActionResult>;
  deleteProduct: (productId: string) => Promise<ActionResult>;
  savePackageBundle: (
    input: Omit<CmsPackageBundle, 'id'> & { id?: string }
  ) => Promise<ActionResult>;
  deletePackageBundle: (id: string) => Promise<ActionResult>;
  saveTestimonial: (
    input: Omit<CmsTestimonial, 'id' | 'initials'> & { id?: string; initials?: string }
  ) => Promise<ActionResult>;
  deleteTestimonial: (id: string) => Promise<ActionResult>;
  saveFaq: (input: Omit<CmsFaqItem, 'id'> & { id?: string }) => Promise<ActionResult>;
  deleteFaq: (id: string) => Promise<ActionResult>;
  saveSiteSection: <K extends SiteSectionKey>(
    key: K,
    content: SiteContentBundle[K]
  ) => Promise<ActionResult>;
  refreshStoreData: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<NormalizedProduct[]>(buildOptimisticProducts);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [packageBundles, setPackageBundles] = useState<CmsPackageBundle[]>(DEFAULT_PACKAGE_BUNDLES);
  const [testimonials, setTestimonials] = useState<CmsTestimonial[]>(DEFAULT_TESTIMONIALS);
  const [faqs, setFaqs] = useState<CmsFaqItem[]>(DEFAULT_FAQS);
  const [siteContent, setSiteContent] = useState<SiteContentBundle>(DEFAULT_SITE_CONTENT);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(true);
  const [isUsingFallbackCatalog, setIsUsingFallbackCatalog] = useState<boolean>(false);

  const realtimeTimerRef = useRef<number | null>(null);
  const pendingRealtimeScopesRef = useRef({ catalog: false, cms: false, admin: false });
  const suppressRealtimeUntilRef = useRef<number>(0);
  const activeUserIdRef = useRef<string | null>(null);
  const isSupervisorRef = useRef<boolean>(false);
  const canViewStockLogsRef = useRef<boolean>(false);
  isSupervisorRef.current = currentUser?.role === 'Supervisor';
  canViewStockLogsRef.current =
    currentUser?.role === 'Supervisor' || currentUser?.role === 'Admin Gudang';

  const refreshProducts = useCallback(async (includeCostPrice = isSupervisorRef.current) => {
    try {
      const dbProducts = await fetchProductsFromDb({ includeCostPrice });
      setProducts(dbProducts);
      setIsUsingFallbackCatalog(false);
    } catch (err) {
      console.error('Gagal memuat katalog produk dari Supabase:', err);
      setIsUsingFallbackCatalog(true);
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  const refreshCmsContent = useCallback(async () => {
    try {
      const [dbBundles, dbTestimonials, dbFaqs, dbSiteContent] = await Promise.all([
        fetchPackageBundlesFromDb(),
        fetchTestimonialsFromDb(),
        fetchFaqsFromDb(),
        fetchSiteContentFromDb(),
      ]);
      const isCompletelyEmptyUnseededDb =
        dbBundles.length === 0 && dbTestimonials.length === 0 && dbFaqs.length === 0;
      if (!isCompletelyEmptyUnseededDb) {
        if (dbBundles.length > 0) setPackageBundles(dbBundles);
        if (dbTestimonials.length > 0) setTestimonials(dbTestimonials);
        if (dbFaqs.length > 0) setFaqs(dbFaqs);
      }
      setSiteContent(dbSiteContent);
    } catch (err) {
      console.error('Gagal memuat konten CMS etalase dari Supabase:', err);
    }
  }, []);

  const refreshAdminRecords = useCallback(
    async (
      includeCostPrice = isSupervisorRef.current,
      includeStockLogs = canViewStockLogsRef.current
    ) => {
      try {
        const [dbTransactions, dbLogs] = await Promise.all([
          fetchTransactionsFromDb({ includeCostPrice }),
          includeStockLogs
            ? fetchStockLogsFromDb({ includeCostPrice })
            : Promise.resolve<StockLog[]>([]),
        ]);
        setTransactions(dbTransactions);
        setStockLogs(dbLogs);
      } catch (err) {
        console.error('Gagal memuat transaksi & mutasi stok:', err);
      }
    },
    []
  );

  const refreshStoreData = useCallback(async () => {
    const canViewCost = currentUser?.role === 'Supervisor';
    const canViewLogs =
      currentUser?.role === 'Supervisor' || currentUser?.role === 'Admin Gudang';
    await Promise.all([refreshProducts(canViewCost), refreshCmsContent()]);
    if (currentUser) {
      await refreshAdminRecords(canViewCost, canViewLogs);
    }
  }, [refreshProducts, refreshCmsContent, refreshAdminRecords, currentUser]);

  // Hydrate initial public catalog & CMS + restore active Supabase Auth session
  useEffect(() => {
    let active = true;

    void refreshProducts(false);
    void refreshCmsContent();

    const loadSessionAndProfile = async (userId: string | null) => {
      if (!active) return;
      if (!userId) {
        activeUserIdRef.current = null;
        setCurrentUser(null);
        setTransactions([]);
        setStockLogs([]);
        void refreshProducts(false);
        setIsAuthLoading(false);
        return;
      }

      const profile = await fetchStaffProfileById(userId);
      if (!active) return;

      if (profile) {
        activeUserIdRef.current = profile.id;
        const isSup = profile.role === 'Supervisor';
        const canLogs = profile.role === 'Supervisor' || profile.role === 'Admin Gudang';
        setCurrentUser(profile);
        await Promise.all([
          refreshProducts(isSup),
          refreshAdminRecords(isSup, canLogs),
        ]);
      } else {
        activeUserIdRef.current = null;
        setCurrentUser(null);
        setTransactions([]);
        setStockLogs([]);
        void refreshProducts(false);
      }
      if (active) {
        setIsAuthLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      void loadSessionAndProfile(session?.user?.id ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        if (!active) return;
        activeUserIdRef.current = null;
        setCurrentUser(null);
        setTransactions([]);
        setStockLogs([]);
        void refreshProducts(false);
        setIsAuthLoading(false);
        return;
      }

      const uid = session?.user?.id ?? null;
      // Avoid tearing down/reloading on hourly TOKEN_REFRESHED for an already-hydrated session
      if (event === 'TOKEN_REFRESHED' && uid && uid === activeUserIdRef.current) {
        return;
      }

      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        if (event === 'SIGNED_IN' && uid && uid === activeUserIdRef.current) {
          return;
        }
        window.setTimeout(() => {
          void loadSessionAndProfile(uid);
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshProducts, refreshCmsContent, refreshAdminRecords]);

  // Realtime DB sync for catalog, CMS landing content & admin records (keyed by stable id/role)
  const currentUserId = currentUser?.id ?? null;
  const currentUserRole = currentUser?.role ?? null;

  useEffect(() => {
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

    return () => {
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current);
        realtimeTimerRef.current = null;
      }
      pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, currentUserRole, refreshProducts, refreshCmsContent, refreshAdminRecords]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<ActionResult> => {
      const email = resolveStaffEmail(identifier);
      if (!email || !password) {
        return { ok: false, error: 'Masukkan email/username dan kata sandi staff.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        return {
          ok: false,
          error:
            error?.message === 'Invalid login credentials'
              ? 'Email/username atau kata sandi salah. Periksa kembali kredensial staff Anda.'
              : error?.message || 'Gagal masuk ke sistem.',
        };
      }

      const profile = await fetchStaffProfileById(data.user.id);
      if (!profile) {
        await supabase.auth.signOut();
        return {
          ok: false,
          error: 'Akun berhasil login namun profil staff belum terdaftar di database.',
        };
      }

      const isSup = profile.role === 'Supervisor';
      const canLogs = profile.role === 'Supervisor' || profile.role === 'Admin Gudang';
      activeUserIdRef.current = profile.id;
      setCurrentUser(profile);
      await Promise.all([
        refreshProducts(isSup),
        refreshAdminRecords(isSup, canLogs),
      ]);
      return { ok: true };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const logout = useCallback(async () => {
    activeUserIdRef.current = null;
    await supabase.auth.signOut();
    setCurrentUser(null);
    setTransactions([]);
    setStockLogs([]);
    void refreshProducts(false);
  }, [refreshProducts]);

  const updateProfile = useCallback(
    async (updates: { name: string; branch: string }): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sesi staff tidak ditemukan.' };
      }

      const res = await updateStaffProfileInDb(currentUser.id, updates);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error || 'Gagal memperbarui profil.' };
      }

      setCurrentUser(res.user);
      return { ok: true };
    },
    [currentUser]
  );

  const completeCheckout = useCallback(
    async (payload: CheckoutPayload): Promise<CheckoutResult> => {
      if (payload.items.length === 0) {
        return { ok: false, error: 'Keranjang belanja masih kosong.' };
      }

      const pricing = calculatePosPricing(payload.items, payload.pricingMode);
      const total = pricing.grandTotal;

      if (payload.paymentMethod === 'cash' && payload.cashReceived < total) {
        return {
          ok: false,
          error: `Uang tunai diterima kurang dari total tagihan (Kurang Rp ${(
            total - payload.cashReceived
          ).toLocaleString('id-ID')}).`,
        };
      }

      const markMutationSynced = () => {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
        if (realtimeTimerRef.current) {
          window.clearTimeout(realtimeTimerRef.current);
          realtimeTimerRef.current = null;
        }
      };

      const res = await processPosCheckoutInDb(payload);
      if (!res.ok || !res.transaction) {
        return { ok: false, error: res.error || 'Transaksi gagal diproses.' };
      }

      markMutationSynced();
      await Promise.all([refreshProducts(), refreshAdminRecords()]);
      return { ok: true, transaction: res.transaction };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const voidTransaction = useCallback(
    async (transactionId: string, reason: string): Promise<ActionResult> => {
      const res = await voidPosTransactionInDb(transactionId, reason);
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      pendingRealtimeScopesRef.current = { catalog: false, cms: false, admin: false };
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current);
        realtimeTimerRef.current = null;
      }
      await Promise.all([refreshProducts(), refreshAdminRecords()]);
      return { ok: true };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const adjustStock = useCallback(
    async (
      productId: string,
      variantId: string,
      delta: number,
      type: Exclude<StockAdjustmentType, 'penjualan'>,
      reason: string
    ): Promise<ActionResult> => {
      const res = await adjustVariantStockInDb(productId, variantId, delta, type, reason);
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await Promise.all([refreshProducts(), refreshAdminRecords()]);
      return { ok: true };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const addProduct = useCallback(
    async (input: NewProductInput): Promise<ActionResult> => {
      const res = await createProductInDb(input);
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await Promise.all([refreshProducts(), refreshAdminRecords()]);
      return { ok: true };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const addProductVariant = useCallback(
    async (input: NewVariantInput): Promise<ActionResult> => {
      const res = await addProductVariantInDb(input);
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await Promise.all([refreshProducts(), refreshAdminRecords()]);
      return { ok: true };
    },
    [refreshProducts, refreshAdminRecords]
  );

  const updateProductVariant = useCallback(
    async (
      productId: string,
      variantId: string,
      updates: {
        name: string;
        category: Exclude<ProductCategory, 'all'>;
        origin: string;
        description: string;
        badgeText?: string;
        imageUrl: string;
        variantLabel: string;
        sku: string;
        price: number;
        costPrice: number;
        minStock: number;
        storageLocation: StorageLocation;
        expiredDate: string;
        isGrosirFixed?: boolean;
      }
    ): Promise<ActionResult> => {
      const targetProduct = products.find((p) => p.id === productId);
      const prevUrl = targetProduct?.imageUrl;
      const isOldUrlShared = Boolean(
        prevUrl && products.some((p) => p.id !== productId && p.imageUrl === prevUrl)
      );

      const res = await updateProductVariantInDb(productId, variantId, updates, {
        canUpdateCostPrice: currentUser?.role === 'Supervisor',
        cleanupUnusedImageUrl:
          prevUrl && !isOldUrlShared && prevUrl !== updates.imageUrl ? prevUrl : undefined,
      });
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await refreshProducts();
      return { ok: true };
    },
    [products, refreshProducts, currentUser?.role]
  );

  const deleteProductVariant = useCallback(
    async (productId: string, variantId: string): Promise<ActionResult> => {
      const res = await deleteProductVariantInDb(productId, variantId);
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await refreshProducts();
      return { ok: true };
    },
    [refreshProducts]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<ActionResult> => {
      const targetProduct = products.find((p) => p.id === productId);
      const oldUrl = targetProduct?.imageUrl;
      const isShared = Boolean(
        oldUrl &&
          (products.some((p) => p.id !== productId && p.imageUrl === oldUrl) ||
            siteContent.hero.showcaseImageUrl === oldUrl)
      );
      const res = await deleteProductInDb(productId, {
        cleanupUnusedImageUrl: oldUrl && !isShared ? oldUrl : undefined,
      });
      if (!res.ok) {
        return res;
      }
      suppressRealtimeUntilRef.current = Date.now() + 1800;
      await refreshProducts();
      return { ok: true };
    },
    [products, siteContent.hero.showcaseImageUrl, refreshProducts]
  );

  const savePackageBundle = useCallback(
    async (input: Omit<CmsPackageBundle, 'id'> & { id?: string }): Promise<ActionResult> => {
      const res = await savePackageBundleInDb(input);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const deletePackageBundle = useCallback(
    async (id: string): Promise<ActionResult> => {
      const res = await deletePackageBundleInDb(id);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const saveTestimonial = useCallback(
    async (
      input: Omit<CmsTestimonial, 'id' | 'initials'> & { id?: string; initials?: string }
    ): Promise<ActionResult> => {
      const res = await saveTestimonialInDb(input);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const deleteTestimonial = useCallback(
    async (id: string): Promise<ActionResult> => {
      const res = await deleteTestimonialInDb(id);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const saveFaq = useCallback(
    async (input: Omit<CmsFaqItem, 'id'> & { id?: string }): Promise<ActionResult> => {
      const res = await saveFaqInDb(input);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const deleteFaq = useCallback(
    async (id: string): Promise<ActionResult> => {
      const res = await deleteFaqInDb(id);
      if (res.ok) {
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent]
  );

  const saveSiteSection = useCallback(
    async <K extends SiteSectionKey>(
      key: K,
      content: SiteContentBundle[K]
    ): Promise<ActionResult> => {
      const prevHeroUrl = key === 'hero' ? siteContent.hero.showcaseImageUrl : undefined;
      const res = await saveSiteSectionInDb(key, content);
      if (res.ok) {
        if (key === 'hero' && prevHeroUrl) {
          const nextHeroUrl = (content as SiteContentBundle['hero']).showcaseImageUrl;
          const usedByProduct = products.some((p) => p.imageUrl === prevHeroUrl);
          if (
            prevHeroUrl !== nextHeroUrl &&
            isSupabaseStorageUrl(prevHeroUrl) &&
            !usedByProduct
          ) {
            void deleteStoreImageByUrl(prevHeroUrl).catch(() => {});
          }
        }
        suppressRealtimeUntilRef.current = Date.now() + 1800;
        await refreshCmsContent();
      }
      return res;
    },
    [refreshCmsContent, siteContent.hero.showcaseImageUrl, products]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        transactions,
        stockLogs,
        packageBundles,
        testimonials,
        faqs,
        siteContent,
        currentUser,
        isAuthLoading,
        isCatalogLoading,
        isUsingFallbackCatalog,
        login,
        logout,
        updateProfile,
        completeCheckout,
        voidTransaction,
        adjustStock,
        addProduct,
        addProductVariant,
        updateProductVariant,
        deleteProductVariant,
        deleteProduct,
        savePackageBundle,
        deletePackageBundle,
        saveTestimonial,
        deleteTestimonial,
        saveFaq,
        deleteFaq,
        saveSiteSection,
        refreshStoreData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
