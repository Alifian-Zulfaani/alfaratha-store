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
import {
  DEFAULT_FAQS,
  DEFAULT_PACKAGE_BUNDLES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TESTIMONIALS,
} from '../data/cmsDefaults';
import { hasStoredSupabaseSession } from '../lib/supabaseEnv';
import { buildOptimisticProducts } from '../utils/optimisticCatalog';
import { useStoreRealtime } from '../hooks/useStoreRealtime';
import {
  fetchPublicCmsBundle,
  fetchPublicProducts,
} from '../services/publicApi';

const loadSupabaseClient = () => import('../lib/supabase');
const loadStaffApi = () => import('../services/staffApi');
const loadInventoryApi = () => import('../services/inventoryApi');
const loadTransactionsApi = () => import('../services/transactionsApi');
const loadCmsApi = () => import('../services/cmsApi');
const loadStorageApi = () => import('../services/storageApi');
const loadPricing = () => import('../utils/pricing');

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
  ensureAuthSession: () => Promise<void>;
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
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(hasStoredSupabaseSession);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(true);
  const [isUsingFallbackCatalog, setIsUsingFallbackCatalog] = useState<boolean>(false);

  const activeUserIdRef = useRef<string | null>(null);
  const isSupervisorRef = useRef<boolean>(false);
  const canViewStockLogsRef = useRef<boolean>(false);
  const authInitPromiseRef = useRef<Promise<void> | null>(null);
  const authSubscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    isSupervisorRef.current = currentUser?.role === 'Supervisor';
    canViewStockLogsRef.current =
      currentUser?.role === 'Supervisor' || currentUser?.role === 'Admin Gudang';
  }, [currentUser?.role]);

  const refreshProducts = useCallback(async (includeCostPrice = isSupervisorRef.current) => {
    try {
      const dbProducts = includeCostPrice
        ? await (await loadInventoryApi()).fetchProductsFromDb({ includeCostPrice: true })
        : await fetchPublicProducts();
      if (!mountedRef.current) return;
      setProducts(dbProducts);
      setIsUsingFallbackCatalog(false);
    } catch (err) {
      console.error('Gagal memuat katalog produk dari Supabase:', err);
      if (mountedRef.current) {
        setIsUsingFallbackCatalog(true);
      }
    } finally {
      if (mountedRef.current) {
        setIsCatalogLoading(false);
      }
    }
  }, []);

  const refreshCmsContent = useCallback(async () => {
    try {
      const { packageBundles: dbBundles, testimonials: dbTestimonials, faqs: dbFaqs, siteContent: dbSiteContent } =
        await fetchPublicCmsBundle();
      if (!mountedRef.current) return;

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
        const [{ fetchTransactionsFromDb }, { fetchStockLogsFromDb }] = await Promise.all([
          loadTransactionsApi(),
          includeStockLogs
            ? loadInventoryApi()
            : Promise.resolve({ fetchStockLogsFromDb: null }),
        ]);
        const [dbTransactions, dbLogs] = await Promise.all([
          fetchTransactionsFromDb({ includeCostPrice }),
          fetchStockLogsFromDb
            ? fetchStockLogsFromDb({ includeCostPrice })
            : Promise.resolve<StockLog[]>([]),
        ]);
        if (!mountedRef.current) return;
        setTransactions(dbTransactions);
        setStockLogs(dbLogs);
      } catch (err) {
        console.error('Gagal memuat transaksi & mutasi stok:', err);
      }
    },
    []
  );

  const resetToPublicSession = useCallback(
    (shouldRefreshPublicCatalog = Boolean(activeUserIdRef.current)) => {
      activeUserIdRef.current = null;
      setCurrentUser(null);
      setTransactions([]);
      setStockLogs([]);
      if (shouldRefreshPublicCatalog) {
        void refreshProducts(false);
      }
    },
    [refreshProducts]
  );

  const loadSessionAndProfile = useCallback(
    async (userId: string | null) => {
      if (!mountedRef.current) return;
      if (!userId) {
        resetToPublicSession();
        setIsAuthLoading(false);
        return;
      }

      const { fetchStaffProfileById } = await loadStaffApi();
      const profile = await fetchStaffProfileById(userId);
      if (!mountedRef.current) return;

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
        resetToPublicSession(false);
      }
      if (mountedRef.current) {
        setIsAuthLoading(false);
      }
    },
    [refreshProducts, refreshAdminRecords, resetToPublicSession]
  );

  const ensureAuthSession = useCallback(async () => {
    if (authInitPromiseRef.current) {
      return authInitPromiseRef.current;
    }

    authInitPromiseRef.current = (async () => {
      try {
        if (!activeUserIdRef.current && hasStoredSupabaseSession() && mountedRef.current) {
          setIsAuthLoading(true);
        }
        const { supabase } = await loadSupabaseClient();
        if (!mountedRef.current) return;

        const {
          data: { session },
        } = await supabase.auth.getSession();
        await loadSessionAndProfile(session?.user?.id ?? null);

        if (!mountedRef.current || authSubscriptionRef.current) return;
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, nextSession) => {
          if (event === 'SIGNED_OUT') {
            if (!mountedRef.current) return;
            resetToPublicSession();
            setIsAuthLoading(false);
            return;
          }

          const uid = nextSession?.user?.id ?? null;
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
        authSubscriptionRef.current = subscription;
      } finally {
        if (mountedRef.current) {
          setIsAuthLoading(false);
        }
      }
    })();

    return authInitPromiseRef.current;
  }, [loadSessionAndProfile, resetToPublicSession]);

  const refreshStoreData = useCallback(async () => {
    const canViewCost = currentUser?.role === 'Supervisor';
    const canViewLogs =
      currentUser?.role === 'Supervisor' || currentUser?.role === 'Admin Gudang';
    await Promise.all([refreshProducts(canViewCost), refreshCmsContent()]);
    if (currentUser) {
      await refreshAdminRecords(canViewCost, canViewLogs);
    }
  }, [refreshProducts, refreshCmsContent, refreshAdminRecords, currentUser]);

  // Hydrate public catalog & CMS once via lightweight fetch; only load full Supabase Auth immediately if a session exists
  useEffect(() => {
    mountedRef.current = true;
    queueMicrotask(() => {
      if (!mountedRef.current) return;
      void refreshProducts(false);
      void refreshCmsContent();
      if (hasStoredSupabaseSession()) {
        void ensureAuthSession();
      } else {
        setIsAuthLoading(false);
      }
    });

    return () => {
      mountedRef.current = false;
      authSubscriptionRef.current?.unsubscribe();
      authSubscriptionRef.current = null;
      authInitPromiseRef.current = null;
    };
  }, [refreshProducts, refreshCmsContent, ensureAuthSession]);

  const { suppressAndResetRealtimeQueue } = useStoreRealtime({
    currentUserId: currentUser?.id ?? null,
    currentUserRole: currentUser?.role ?? null,
    refreshProducts,
    refreshCmsContent,
    refreshAdminRecords,
  });

  const login = useCallback(
    async (identifier: string, password: string): Promise<ActionResult> => {
      await ensureAuthSession();
      const [{ supabase }, { fetchStaffProfileById, resolveStaffEmail }] = await Promise.all([
        loadSupabaseClient(),
        loadStaffApi(),
      ]);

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
    [ensureAuthSession, refreshProducts, refreshAdminRecords]
  );

  const logout = useCallback(async () => {
    activeUserIdRef.current = null;
    const { supabase } = await loadSupabaseClient();
    await supabase.auth.signOut();
    resetToPublicSession(true);
  }, [resetToPublicSession]);

  const updateProfile = useCallback(
    async (updates: { name: string; branch: string }): Promise<ActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sesi staff tidak ditemukan.' };
      }

      const { updateStaffProfileInDb } = await loadStaffApi();
      const res = await updateStaffProfileInDb(currentUser.id, updates);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error || 'Gagal memperbarui profil.' };
      }

      setCurrentUser(res.user);
      return { ok: true };
    },
    [currentUser]
  );

  const runStoreMutation = useCallback(
    async <T extends ActionResult>(
      task: () => Promise<T>,
      options?: { withAdminRecords?: boolean }
    ): Promise<T> => {
      const res = await task();
      if (res.ok) {
        suppressAndResetRealtimeQueue();
        if (options?.withAdminRecords) {
          await Promise.all([refreshProducts(), refreshAdminRecords()]);
        } else {
          await refreshProducts();
        }
      }
      return res;
    },
    [suppressAndResetRealtimeQueue, refreshProducts, refreshAdminRecords]
  );

  const runCmsMutation = useCallback(
    async (task: () => Promise<ActionResult>): Promise<ActionResult> => {
      const res = await task();
      if (res.ok) {
        suppressAndResetRealtimeQueue();
        await refreshCmsContent();
      }
      return res;
    },
    [suppressAndResetRealtimeQueue, refreshCmsContent]
  );

  const completeCheckout = useCallback(
    async (payload: CheckoutPayload): Promise<CheckoutResult> => {
      if (payload.items.length === 0) {
        return { ok: false, error: 'Keranjang belanja masih kosong.' };
      }

      const { calculatePosPricing } = await loadPricing();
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

      return runStoreMutation(
        async () => {
          const { processPosCheckoutInDb } = await loadTransactionsApi();
          const res = await processPosCheckoutInDb(payload);
          if (!res.ok || !res.transaction) {
            return { ok: false, error: res.error || 'Transaksi gagal diproses.' };
          }
          return { ok: true, transaction: res.transaction };
        },
        { withAdminRecords: true }
      );
    },
    [runStoreMutation]
  );

  const voidTransaction = useCallback(
    (transactionId: string, reason: string): Promise<ActionResult> =>
      runStoreMutation(
        async () => {
          const { voidPosTransactionInDb } = await loadTransactionsApi();
          return voidPosTransactionInDb(transactionId, reason);
        },
        { withAdminRecords: true }
      ),
    [runStoreMutation]
  );

  const adjustStock = useCallback(
    (
      productId: string,
      variantId: string,
      delta: number,
      type: Exclude<StockAdjustmentType, 'penjualan'>,
      reason: string
    ): Promise<ActionResult> =>
      runStoreMutation(
        async () => {
          const { adjustVariantStockInDb } = await loadInventoryApi();
          return adjustVariantStockInDb(productId, variantId, delta, type, reason);
        },
        { withAdminRecords: true }
      ),
    [runStoreMutation]
  );

  const addProduct = useCallback(
    (input: NewProductInput): Promise<ActionResult> =>
      runStoreMutation(
        async () => {
          const { createProductInDb } = await loadInventoryApi();
          return createProductInDb(input);
        },
        { withAdminRecords: true }
      ),
    [runStoreMutation]
  );

  const addProductVariant = useCallback(
    (input: NewVariantInput): Promise<ActionResult> =>
      runStoreMutation(
        async () => {
          const { addProductVariantInDb } = await loadInventoryApi();
          return addProductVariantInDb(input);
        },
        { withAdminRecords: true }
      ),
    [runStoreMutation]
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

      return runStoreMutation(async () => {
        const { updateProductVariantInDb } = await loadInventoryApi();
        return updateProductVariantInDb(productId, variantId, updates, {
          canUpdateCostPrice: currentUser?.role === 'Supervisor',
          cleanupUnusedImageUrl:
            prevUrl && !isOldUrlShared && prevUrl !== updates.imageUrl ? prevUrl : undefined,
        });
      });
    },
    [products, runStoreMutation, currentUser?.role]
  );

  const deleteProductVariant = useCallback(
    (productId: string, variantId: string): Promise<ActionResult> =>
      runStoreMutation(async () => {
        const { deleteProductVariantInDb } = await loadInventoryApi();
        return deleteProductVariantInDb(productId, variantId);
      }),
    [runStoreMutation]
  );

  const deleteProduct = useCallback(
    (productId: string): Promise<ActionResult> => {
      const targetProduct = products.find((p) => p.id === productId);
      const oldUrl = targetProduct?.imageUrl;
      const isShared = Boolean(
        oldUrl &&
          (products.some((p) => p.id !== productId && p.imageUrl === oldUrl) ||
            siteContent.hero.showcaseImageUrl === oldUrl)
      );
      return runStoreMutation(async () => {
        const { deleteProductInDb } = await loadInventoryApi();
        return deleteProductInDb(productId, {
          cleanupUnusedImageUrl: oldUrl && !isShared ? oldUrl : undefined,
        });
      });
    },
    [products, siteContent.hero.showcaseImageUrl, runStoreMutation]
  );

  const savePackageBundle = useCallback(
    (input: Omit<CmsPackageBundle, 'id'> & { id?: string }): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { savePackageBundleInDb } = await loadCmsApi();
        return savePackageBundleInDb(input);
      }),
    [runCmsMutation]
  );

  const deletePackageBundle = useCallback(
    (id: string): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { deletePackageBundleInDb } = await loadCmsApi();
        return deletePackageBundleInDb(id);
      }),
    [runCmsMutation]
  );

  const saveTestimonial = useCallback(
    (
      input: Omit<CmsTestimonial, 'id' | 'initials'> & { id?: string; initials?: string }
    ): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { saveTestimonialInDb } = await loadCmsApi();
        return saveTestimonialInDb(input);
      }),
    [runCmsMutation]
  );

  const deleteTestimonial = useCallback(
    (id: string): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { deleteTestimonialInDb } = await loadCmsApi();
        return deleteTestimonialInDb(id);
      }),
    [runCmsMutation]
  );

  const saveFaq = useCallback(
    (input: Omit<CmsFaqItem, 'id'> & { id?: string }): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { saveFaqInDb } = await loadCmsApi();
        return saveFaqInDb(input);
      }),
    [runCmsMutation]
  );

  const deleteFaq = useCallback(
    (id: string): Promise<ActionResult> =>
      runCmsMutation(async () => {
        const { deleteFaqInDb } = await loadCmsApi();
        return deleteFaqInDb(id);
      }),
    [runCmsMutation]
  );

  const saveSiteSection = useCallback(
    async <K extends SiteSectionKey>(
      key: K,
      content: SiteContentBundle[K]
    ): Promise<ActionResult> => {
      const prevHeroUrl = key === 'hero' ? siteContent.hero.showcaseImageUrl : undefined;
      return runCmsMutation(async () => {
        const { saveSiteSectionInDb } = await loadCmsApi();
        const res = await saveSiteSectionInDb(key, content);
        if (res.ok && key === 'hero' && prevHeroUrl) {
          const nextHeroUrl = (content as SiteContentBundle['hero']).showcaseImageUrl;
          const usedByProduct = products.some((p) => p.imageUrl === prevHeroUrl);
          if (prevHeroUrl !== nextHeroUrl && !usedByProduct) {
            const { deleteStoreImageByUrl, isSupabaseStorageUrl } = await loadStorageApi();
            if (isSupabaseStorageUrl(prevHeroUrl)) {
              void deleteStoreImageByUrl(prevHeroUrl).catch(() => {});
            }
          }
        }
        return res;
      });
    },
    [runCmsMutation, siteContent.hero.showcaseImageUrl, products]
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
        ensureAuthSession,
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
