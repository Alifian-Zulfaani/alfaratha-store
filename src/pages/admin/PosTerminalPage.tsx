import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Banknote,
  QrCode,
  Landmark,
  CreditCard,
  Printer,
  AlertCircle,
  UserCheck,
  Tag,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  X,
  Phone,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { CartItem, PaymentMethod, PricingMode, ProductCategory, TransactionRecord } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { calculatePosPricing, JAMAAH_MIN_ELIGIBLE_UNITS } from '../../utils/pricing';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

interface FlattenedPosItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  category: Exclude<ProductCategory, 'all'>;
  origin: string;
  imageUrl: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  isGrosirFixed: boolean;
  badgeText?: string;
}

const CATEGORY_LABELS: { key: ProductCategory; label: string }[] = [
  { key: 'all', label: 'Semua Produk' },
  { key: 'kurma', label: 'Kurma Premium' },
  { key: 'kismis-kacang', label: 'Kacang & Kismis' },
  { key: 'cokelat-gift', label: 'Cokelat & Suvenir' },
  { key: 'zamzam-herbal', label: 'Air Zamzam & Herbal' },
  { key: 'paket', label: 'Paket Oleh-Oleh' },
];

interface PosCartDraft {
  cart: CartItem[];
  pricingMode: PricingMode;
  customerName: string;
  customerPhone: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

const VALID_PRICING_MODES = new Set<PricingMode>(['eceran', 'jamaah']);
const VALID_PAYMENT_METHODS = new Set<PaymentMethod>(['cash', 'qris', 'transfer', 'edc']);

function loadPosDraft(storageKey: string): PosCartDraft | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PosCartDraft>;
    if (!parsed || typeof parsed !== 'object') return null;

    const cart = Array.isArray(parsed.cart)
      ? parsed.cart.filter(
          (item): item is CartItem =>
            Boolean(item) &&
            typeof item.productId === 'string' &&
            typeof item.variantId === 'string' &&
            typeof item.quantity === 'number' &&
            item.quantity > 0
        )
      : [];

    return {
      cart,
      pricingMode: VALID_PRICING_MODES.has(parsed.pricingMode as PricingMode)
        ? (parsed.pricingMode as PricingMode)
        : 'eceran',
      customerName: typeof parsed.customerName === 'string' ? parsed.customerName : '',
      customerPhone: typeof parsed.customerPhone === 'string' ? parsed.customerPhone : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      paymentMethod: VALID_PAYMENT_METHODS.has(parsed.paymentMethod as PaymentMethod)
        ? (parsed.paymentMethod as PaymentMethod)
        : 'cash',
    };
  } catch {
    return null;
  }
}

function formatQuickCashLabel(val: number): string {
  if (val >= 1_000_000) {
    const jt = val / 1_000_000;
    const formatted = Number.isInteger(jt)
      ? String(jt)
      : jt.toLocaleString('id-ID', { maximumFractionDigits: 2 });
    return `${formatted}jt`;
  }
  return `${Math.round(val / 1000)}rb`;
}

export const PosTerminalPage: React.FC = () => {
  const { products, currentUser, completeCheckout } = useStore();
  const { toast } = useToast();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const categoryTrackRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pricingMode, setPricingMode] = useState<PricingMode>('eceran');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashReceivedInput, setCashReceivedInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<TransactionRecord | null>(null);
  const [clearCartModalOpen, setClearCartModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'catalog' | 'cart'>('catalog');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [editingQty, setEditingQty] = useState<{ key: string; value: string } | null>(null);

  const draftStorageKey = useMemo(
    () => (currentUser?.id ? `alfaratha_pos_draft_${currentUser.id}` : null),
    [currentUser?.id]
  );
  const hydratedDraftKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!draftStorageKey) {
      hydratedDraftKeyRef.current = null;
      return;
    }
    if (hydratedDraftKeyRef.current === draftStorageKey) return;

    const draft = loadPosDraft(draftStorageKey);
    if (draft) {
      setCart(draft.cart);
      setPricingMode(draft.pricingMode);
      setCustomerName(draft.customerName);
      setCustomerPhone(draft.customerPhone);
      setNotes(draft.notes);
      setPaymentMethod(draft.paymentMethod);
    }
    hydratedDraftKeyRef.current = draftStorageKey;
  }, [draftStorageKey]);

  useEffect(() => {
    if (!draftStorageKey || hydratedDraftKeyRef.current !== draftStorageKey) return;
    try {
      const isClean =
        cart.length === 0 &&
        customerName === '' &&
        customerPhone === '' &&
        notes === '' &&
        pricingMode === 'eceran' &&
        paymentMethod === 'cash';

      if (isClean) {
        window.sessionStorage.removeItem(draftStorageKey);
      } else {
        const payload: PosCartDraft = {
          cart,
          pricingMode,
          customerName,
          customerPhone,
          notes,
          paymentMethod,
        };
        window.sessionStorage.setItem(draftStorageKey, JSON.stringify(payload));
      }
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }, [draftStorageKey, cart, pricingMode, customerName, customerPhone, notes, paymentMethod]);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (!categoryTrackRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    categoryTrackRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Flatten products into sellable SKU variants
  const posItems = useMemo<FlattenedPosItem[]>(() => {
    const list: FlattenedPosItem[] = [];
    for (const p of products) {
      for (const v of p.variants) {
        list.push({
          productId: p.id,
          variantId: v.id,
          sku: v.sku,
          name: p.name,
          variantLabel: v.label,
          category: p.category,
          origin: p.origin,
          imageUrl: p.imageUrl,
          price: v.price,
          costPrice: v.costPrice,
          stock: v.stock,
          minStock: v.minStock,
          isGrosirFixed: v.isGrosirFixed,
          badgeText: p.badgeText,
        });
      }
    }
    return list;
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posItems.length };
    for (const item of posItems) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [posItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posItems.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.variantLabel.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [posItems, activeCategory, searchQuery]);

  // Financial Calculations (synchronized with PostgreSQL process_pos_checkout)
  const pricing = useMemo(
    () => calculatePosPricing(cart, pricingMode),
    [cart, pricingMode]
  );
  const {
    totalUnits: totalUnitsInCart,
    eligibleUnits,
    fixedGrosirUnits,
    subtotal,
    discountRate,
    discount,
    grandTotal,
    qualifiesForJamaahDiscount,
    unitsNeededForJamaah,
  } = pricing;

  const numericCashReceived = parseInt(cashReceivedInput.replace(/\D/g, '') || '0', 10) || 0;
  const changeAmount =
    paymentMethod === 'cash' ? Math.max(0, numericCashReceived - grandTotal) : 0;
  const isCashShort =
    paymentMethod === 'cash' && cart.length > 0 && numericCashReceived < grandTotal;

  const cartRef = useRef<CartItem[]>(cart);
  cartRef.current = cart;
  const isProcessingCheckoutRef = useRef(isProcessingCheckout);
  isProcessingCheckoutRef.current = isProcessingCheckout;
  const toastRef = useRef(toast);
  toastRef.current = toast;

  // Keep cart maxStock & pricing metadata synchronized with latest products stock
  useEffect(() => {
    const currentCart = cartRef.current;
    if (currentCart.length === 0) return;

    const warnings: string[] = [];
    let changed = false;

    const nextCart = currentCart
      .map((c): CartItem | null => {
        const liveItem = posItems.find(
          (i) => i.productId === c.productId && i.variantId === c.variantId
        );
        if (!liveItem) {
          changed = true;
          warnings.push(
            `Item "${c.productName} (${c.variantLabel})" dihapus karena varian tidak lagi tersedia.`
          );
          return null;
        }
        const clampedQty = Math.min(c.quantity, Math.max(0, liveItem.stock));
        if (clampedQty === 0) {
          changed = true;
          warnings.push(
            `Stok "${c.productName} (${c.variantLabel})" habis dan dihapus dari keranjang.`
          );
          return null;
        }
        if (clampedQty < c.quantity) {
          changed = true;
          warnings.push(
            `Jumlah "${c.productName} (${c.variantLabel})" disesuaikan menjadi ${clampedQty} unit mengikuti sisa stok.`
          );
        }
        if (
          c.maxStock !== liveItem.stock ||
          c.unitPrice !== liveItem.price ||
          c.isGrosirFixed !== liveItem.isGrosirFixed ||
          clampedQty !== c.quantity
        ) {
          changed = true;
          return {
            ...c,
            maxStock: liveItem.stock,
            unitPrice: liveItem.price,
            isGrosirFixed: liveItem.isGrosirFixed,
            quantity: clampedQty,
          };
        }
        return c;
      })
      .filter((c): c is CartItem => c !== null && c.quantity > 0);

    if (!changed) return;
    setCart(nextCart);
    if (warnings.length > 0 && !isProcessingCheckoutRef.current) {
      toastRef.current.warning(warnings[0], {
        title: 'Penyesuaian Stok Realtime',
        replaceKey: 'pos-stock-sync',
        durationMs: 4200,
      });
    }
  }, [posItems]);

  const handleAddToCart = (item: FlattenedPosItem) => {
    setErrorMsg('');
    if (item.stock <= 0) {
      const msg = `Stok "${item.name} (${item.variantLabel})" sedang habis.`;
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Stok Habis' });
      return;
    }

    const existing = cart.find(
      (c) => c.productId === item.productId && c.variantId === item.variantId
    );
    if (existing && existing.quantity >= item.stock) {
      const msg = `Maksimal stok tersedia untuk "${item.name} (${item.variantLabel})" hanya ${item.stock} unit.`;
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Batas Stok Tercapai', replaceKey: 'pos-cart' });
      return;
    }

    const nextQty = existing ? existing.quantity + 1 : 1;
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (c) => c.productId === item.productId && c.variantId === item.variantId
      );
      if (existingIdx >= 0) {
        const current = prev[existingIdx];
        if (current.quantity >= item.stock) return prev;
        const next = [...prev];
        next[existingIdx] = {
          ...current,
          quantity: current.quantity + 1,
          maxStock: item.stock,
        };
        return next;
      }

      return [
        ...prev,
        {
          productId: item.productId,
          variantId: item.variantId,
          sku: item.sku,
          productName: item.name,
          variantLabel: item.variantLabel,
          category: item.category,
          imageUrl: item.imageUrl,
          unitPrice: item.price,
          costPrice: item.costPrice,
          quantity: 1,
          maxStock: item.stock,
          isGrosirFixed: item.isGrosirFixed,
        },
      ];
    });

    toast.success(
      `${item.name} (${item.variantLabel}) • ${nextQty} unit di keranjang.`,
      {
        title: 'Ditambahkan ke Keranjang',
        replaceKey: 'pos-cart',
        durationMs: 2000,
      }
    );
  };

  const handleUpdateQty = (productId: string, variantId: string, delta: number) => {
    setErrorMsg('');
    const target = cart.find(
      (i) => i.productId === productId && i.variantId === variantId
    );
    if (!target) return;

    const nextQty = target.quantity + delta;
    if (nextQty > target.maxStock) {
      const msg = `Stok "${target.productName} (${target.variantLabel})" tersisa ${target.maxStock} unit.`;
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Batas Stok Tercapai', replaceKey: 'pos-cart' });
      return;
    }

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.variantId !== variantId) return item;
          const updated = item.quantity + delta;
          if (updated <= 0) return null;
          if (updated > item.maxStock) return item;
          return { ...item, quantity: updated };
        })
        .filter((i): i is CartItem => i !== null)
    );

    if (nextQty <= 0) {
      toast.info(`${target.productName} (${target.variantLabel}) dihapus dari keranjang.`, {
        title: 'Item Dihapus',
        replaceKey: 'pos-cart',
        durationMs: 2000,
      });
    } else {
      toast.info(`${target.productName} (${target.variantLabel}) menjadi ${nextQty} unit.`, {
        title: 'Jumlah Diperbarui',
        replaceKey: 'pos-cart',
        durationMs: 1800,
      });
    }
  };

  const handleRemoveItem = (productId: string, variantId: string) => {
    setErrorMsg('');
    const target = cart.find(
      (i) => i.productId === productId && i.variantId === variantId
    );
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
    );
    if (target) {
      toast.info(`${target.productName} (${target.variantLabel}) dihapus dari keranjang.`, {
        title: 'Item Dihapus',
        replaceKey: 'pos-cart',
        durationMs: 2200,
      });
    }
  };

  const handleSetExactQty = (productId: string, variantId: string, rawValue: string) => {
    setErrorMsg('');
    const itemKey = `${productId}-${variantId}`;
    const digitsOnly = rawValue.replace(/\D/g, '');
    if (digitsOnly === '') {
      setEditingQty({ key: itemKey, value: '' });
      return;
    }

    const parsed = parseInt(digitsOnly, 10);
    if (!Number.isFinite(parsed)) return;

    const target = cart.find(
      (i) => i.productId === productId && i.variantId === variantId
    );
    if (!target) return;

    if (parsed <= 0) {
      setEditingQty({ key: itemKey, value: '1' });
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: 1 }
            : item
        )
      );
      return;
    }

    if (parsed > target.maxStock) {
      const clamped = Math.max(1, target.maxStock);
      const msg = `Stok "${target.productName} (${target.variantLabel})" tersisa ${target.maxStock} unit.`;
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Batas Stok Tercapai', replaceKey: 'pos-cart' });
      setEditingQty({ key: itemKey, value: String(clamped) });
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: clamped }
            : item
        )
      );
      return;
    }

    setEditingQty({ key: itemKey, value: String(parsed) });
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: parsed }
          : item
      )
    );
  };

  const handleClearCart = () => {
    setCart([]);
    setCashReceivedInput('');
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setEditingQty(null);
    setErrorMsg('');
    if (draftStorageKey) {
      try {
        window.sessionStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage error
      }
    }
    toast.info('Daftar item di keranjang kasir telah dikosongkan.', {
      title: 'Keranjang Kosong',
      replaceKey: 'pos-cart',
      durationMs: 2200,
    });
  };

  const handleCheckout = async () => {
    if (isProcessingCheckout) return;
    setErrorMsg('');
    if (cart.length === 0) {
      const msg = 'Tambahkan minimal 1 produk ke keranjang terlebih dahulu.';
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Keranjang Kosong' });
      return;
    }

    setIsProcessingCheckout(true);
    try {
      const res = await completeCheckout({
        items: cart,
        customerName: customerName || 'Pelanggan Walk-In',
        customerPhone: customerPhone.trim() || undefined,
        pricingMode,
        paymentMethod,
        cashReceived: paymentMethod === 'cash' ? numericCashReceived : grandTotal,
        notes,
      });

      if (!res.ok) {
        const msg = res.error || 'Checkout gagal diproses.';
        setErrorMsg(msg);
        toast.error(msg, { title: 'Transaksi Gagal' });
        return;
      }

      if (res.transaction) {
        setActiveReceipt(res.transaction);
        setCart([]);
        setCashReceivedInput('');
        setCustomerName('');
        setCustomerPhone('');
        setNotes('');
        setEditingQty(null);
        if (draftStorageKey) {
          try {
            window.sessionStorage.removeItem(draftStorageKey);
          } catch {
            // Ignore storage error
          }
        }
        toast.success(
          `Faktur ${res.transaction.invoiceNumber} (${formatIDR(res.transaction.total)}) berhasil diproses.`,
          { title: 'Transaksi Selesai' }
        );
      }
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  const handleCheckoutRef = useRef(handleCheckout);
  handleCheckoutRef.current = handleCheckout;
  const modalOpenRef = useRef(false);
  modalOpenRef.current = clearCartModalOpen || Boolean(activeReceipt) || isProcessingCheckout;

  // Keyboard shortcuts F2 or / (focus search) and F9 (checkout when no modal open)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'F2' || (e.key === '/' && !isTyping && !modalOpenRef.current)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (modalOpenRef.current) return;
        void handleCheckoutRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const quickCashOptions = useMemo(() => {
    if (grandTotal <= 0) return [50000, 100000, 200000, 500000];
    const roundUp50 = Math.ceil(grandTotal / 50000) * 50000;
    const roundUp100 = Math.ceil(grandTotal / 100000) * 100000;
    const candidates = Array.from(
      new Set([
        grandTotal,
        roundUp50 === grandTotal ? grandTotal + 50000 : roundUp50,
        roundUp100 <= roundUp50 ? roundUp50 + 50000 : roundUp100,
        Math.max(500000, roundUp100 + 100000),
      ])
    );
    return candidates.slice(0, 4);
  }, [grandTotal]);

  const paymentOptions: {
    id: PaymentMethod;
    label: string;
    sub: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'cash', label: 'Tunai / Cash', sub: 'Kasir Langsung', icon: Banknote },
    { id: 'qris', label: 'QRIS', sub: 'Scan QR', icon: QrCode },
    { id: 'transfer', label: 'Transfer Bank', sub: 'BSI / BCA', icon: Landmark },
    { id: 'edc', label: 'Debit EDC', sub: 'Kartu Debit', icon: CreditCard },
  ];

  return (
    <div className="flex flex-col flex-1 h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] max-h-[calc(100dvh-3.5rem)] sm:max-h-[calc(100dvh-4rem)] overflow-hidden bg-[#F8FAF9]">
      {/* Mobile Tab Switcher (Catalog vs Cart) */}
      <div
        role="tablist"
        aria-label="Navigasi terminal kasir mobile"
        className="lg:hidden shrink-0 z-20 bg-white border-b border-[#E2E8E5] grid grid-cols-2 p-1.5 gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'catalog'}
          onClick={() => setMobileTab('catalog')}
          className={`py-2 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            mobileTab === 'catalog'
              ? 'bg-[#18221E] text-white'
              : 'bg-[#F1F5F3] text-[#52605A]'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Katalog Kasir ({filteredItems.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'cart'}
          onClick={() => setMobileTab('cart')}
          className={`py-2 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            mobileTab === 'cart'
              ? 'bg-[#3A6B5C] text-white'
              : 'bg-[#F1F5F3] text-[#52605A]'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Keranjang ({totalUnitsInCart})</span>
        </button>
      </div>

      {/* Split Workspace: Bounded Viewport Height on All Breakpoints for Pinned Search & Controls */}
      <div className="flex flex-col lg:flex-row flex-1 items-stretch min-h-0 overflow-hidden">
        {/* LEFT PANEL: Product Catalog Grid (62%) */}
        <section
          className={`w-full lg:w-[62%] xl:w-[64%] h-full p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5 min-w-0 min-h-0 ${
            mobileTab === 'cart' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Pinned Search & Category Filter Bar */}
          <div className="bg-white border border-[#E2E8E5] p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3 shrink-0 shadow-[0_2px_10px_-4px_rgba(24,34,30,0.06)]">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                id="pos-search"
                name="posSearch"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari produk, varian, atau kode SKU..."
                aria-label="Cari produk kasir"
                className="w-full h-9 sm:h-10 pl-9 pr-9 sm:pr-16 bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:bg-white text-sm text-[#18221E] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 sm:right-9 top-1/2 -translate-y-1/2 text-[#7E8E87] hover:text-[#18221E] p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-[#E2E8E5] text-[#52605A] text-[10px] font-mono font-semibold">
                F2
              </span>
            </div>

            {/* Category Filter Pills with visible scroll & navigation arrows */}
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                aria-label="Geser kategori ke kiri"
                className="hidden sm:flex w-7 h-7 items-center justify-center border border-[#E2E8E5] bg-[#F8FAF9] hover:bg-[#E6EFEA] text-[#18221E] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                ref={categoryTrackRef}
                className="flex items-center gap-1.5 overflow-x-auto pb-1.5 flex-1 min-w-0 scroll-smooth"
              >
                {CATEGORY_LABELS.map((cat) => {
                  const isActive = activeCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setActiveCategory(cat.key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                        isActive
                          ? 'bg-[#3A6B5C] text-white border-[#3A6B5C]'
                          : 'bg-[#F1F5F3] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E] hover:text-[#18221E]'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono leading-none ${
                          isActive ? 'bg-white/20 text-white' : 'bg-white text-[#52605A]'
                        }`}
                      >
                        {categoryCounts[cat.key] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollCategories('right')}
                aria-label="Geser kategori ke kanan"
                className="hidden sm:flex w-7 h-7 items-center justify-center border border-[#E2E8E5] bg-[#F8FAF9] hover:bg-[#E6EFEA] text-[#18221E] shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Product SKU Grid Container */}
          <div className="flex-1 overflow-y-auto pr-1 sm:pr-1.5 min-h-0">
            {filteredItems.length === 0 ? (
              <div className="bg-white border border-[#E2E8E5] p-8 sm:p-10 text-center text-sm text-[#52605A]">
                Tidak ada produk atau SKU yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-3.5 pb-2">
              {filteredItems.map((item) => {
                const isOutOfStock = item.stock <= 0;
                const isLowStock = item.stock > 0 && item.stock <= item.minStock;
                const inCart = cart.find(
                  (c) => c.productId === item.productId && c.variantId === item.variantId
                );

                return (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className={`bg-white border transition-colors flex flex-col justify-between p-3 sm:p-3.5 ${
                      isOutOfStock
                        ? 'border-[#E2E8E5] opacity-70'
                        : inCart
                        ? 'border-[#3A6B5C] shadow-[0_4px_20px_-2px_rgba(58,107,92,0.12)]'
                        : 'border-[#E2E8E5] hover:border-[#3A6B5C]/50 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)]'
                    }`}
                  >
                    <div>
                      <div className="relative w-full h-28 sm:h-32 bg-[#F1F5F3] border border-[#E2E8E5] overflow-hidden mb-2.5">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          width={240}
                          height={128}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-28 sm:h-32 object-cover"
                        />
                        {(item.badgeText || inCart) && (
                          <div className="absolute top-1.5 inset-x-1.5 flex items-start justify-between gap-1.5 pointer-events-none">
                            {item.badgeText ? (
                              <span className="min-w-0 truncate px-1.5 py-0.5 bg-[#18221E] text-white text-[9.5px] font-semibold uppercase tracking-wider">
                                {item.badgeText}
                              </span>
                            ) : (
                              <span />
                            )}
                            {inCart && (
                              <span className="shrink-0 px-1.5 py-0.5 bg-[#3A6B5C] text-white text-[10px] font-bold">
                                {inCart.quantity} di keranjang
                              </span>
                            )}
                          </div>
                        )}
                        <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate px-1.5 py-0.5 bg-[#3A6B5C] text-white text-[10px] font-medium">
                          {item.variantLabel}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1.5">
                        <p className="min-w-0 truncate text-[10px] font-mono font-semibold uppercase tracking-wider text-[#6F5330]">
                          {item.sku}
                        </p>
                        {item.isGrosirFixed && (
                          <span className="shrink-0 px-1.5 py-0.5 bg-[#FBF7F0] border border-[#8C6D46]/30 text-[#6F5330] text-[9px] font-bold uppercase tracking-wide">
                            Grosir Tetap
                          </span>
                        )}
                      </div>
                      <h3 className="font-headline text-sm font-semibold text-[#18221E] leading-snug line-clamp-1 mt-0.5">
                        {item.name}
                      </h3>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#E2E8E5] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`block text-[10px] font-semibold uppercase ${
                            isOutOfStock
                              ? 'text-[#BA1A1A]'
                              : isLowStock
                              ? 'text-[#6F5330]'
                              : 'text-[#3A6B5C]'
                          }`}
                        >
                          {isOutOfStock
                            ? 'STOK HABIS'
                            : isLowStock
                            ? `STOK: ${item.stock} (MENIPIS)`
                            : `STOK: ${item.stock} UNIT`}
                        </span>
                        <span className="font-headline text-sm font-bold text-[#18221E]">
                          {formatIDR(item.price)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => handleAddToCart(item)}
                        aria-label={`Tambah ${item.name} ${item.variantLabel} ke keranjang`}
                        className={`shrink-0 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 transition-colors ${
                          isOutOfStock
                            ? 'bg-[#E2E8E5] text-[#7E8E87] cursor-not-allowed'
                            : 'bg-[#18221E] hover:bg-[#3A6B5C] text-white cursor-pointer'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isOutOfStock ? 'Habis' : 'Tambah'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Order Cart & Payment Terminal (Independent scroll on Desktop & Mobile Cart Tab) */}
        <aside
          className={`w-full lg:w-[38%] xl:w-[36%] bg-white border-t lg:border-t-0 lg:border-l border-[#E2E8E5] flex flex-col flex-1 lg:flex-none h-full overflow-y-auto min-h-0 ${
            mobileTab === 'catalog' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Cart Header & Mode Switch */}
          <div className="p-3.5 sm:p-4 bg-[#F1F5F3] border-b border-[#E2E8E5] space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <p className="font-headline text-sm font-bold text-[#18221E]">
                Keranjang Kasir • {totalUnitsInCart} Item
              </p>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClearCartModalOpen(true)}
                  className="text-[11px] font-semibold text-[#BA1A1A] hover:underline cursor-pointer"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Pricing Mode Toggle (Eceran vs Jamaah) */}
            <div className="grid grid-cols-2 bg-[#E2E8E5] p-1 gap-1">
              <button
                type="button"
                onClick={() => setPricingMode('eceran')}
                className={`py-1.5 text-[10.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  pricingMode === 'eceran'
                    ? 'bg-[#18221E] text-white'
                    : 'text-[#52605A] hover:text-[#18221E]'
                }`}
              >
                Eceran / Walk-In
              </button>
              <button
                type="button"
                onClick={() => setPricingMode('jamaah')}
                className={`py-1.5 text-[10.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  pricingMode === 'jamaah'
                    ? 'bg-[#3A6B5C] text-white'
                    : 'text-[#52605A] hover:text-[#18221E]'
                }`}
              >
                Harga Jamaah (-20% Min. {JAMAAH_MIN_ELIGIBLE_UNITS})
              </button>
            </div>

            {pricingMode === 'jamaah' && (
              <div
                className={`px-2.5 py-1.5 text-[10.5px] border leading-snug ${
                  qualifiesForJamaahDiscount
                    ? 'bg-[#E6EFEA] border-[#3A6B5C]/30 text-[#2C5246]'
                    : 'bg-[#FBF7F0] border-[#8C6D46]/30 text-[#6F5330]'
                }`}
              >
                {cart.length === 0 ? (
                  <span>
                    Diskon Jamaah -20% berlaku untuk belanja item reguler minimal {JAMAAH_MIN_ELIGIBLE_UNITS} unit (varian grosir pakai tarif tetap).
                  </span>
                ) : eligibleUnits === 0 && fixedGrosirUnits > 0 ? (
                  <span>
                    Keranjang hanya berisi varian Grosir Tetap (sudah bertarif grosir tanpa potongan % tambahan).
                  </span>
                ) : qualifiesForJamaahDiscount ? (
                  <span>
                    Diskon Jamaah -20% aktif untuk {eligibleUnits} unit item reguler
                    {fixedGrosirUnits > 0
                      ? ` (${fixedGrosirUnits} unit grosir pakai tarif tetap)`
                      : ''}
                    .
                  </span>
                ) : (
                  <span>
                    Baru {eligibleUnits}/{JAMAAH_MIN_ELIGIBLE_UNITS} unit item reguler. Tambah{' '}
                    <strong>{unitsNeededForJamaah} unit</strong> lagi untuk aktifkan diskon -20%.
                  </span>
                )}
              </div>
            )}

            {/* Customer Inputs */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 bg-white border border-[#E2E8E5] px-3 py-1.5 focus-within:border-[#3A6B5C]">
                <UserCheck className="w-4 h-4 text-[#3A6B5C] shrink-0" />
                <input
                  id="pos-customer-name"
                  name="customerName"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama Pelanggan / Rombongan KBIH..."
                  aria-label="Nama pelanggan atau rombongan"
                  className="w-full text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none bg-transparent"
                />
              </div>
              <div className="flex items-center gap-2 bg-white border border-[#E2E8E5] px-3 py-1.5 focus-within:border-[#3A6B5C]">
                <Phone className="w-3.5 h-3.5 text-[#7E8E87] shrink-0" />
                <input
                  id="pos-customer-phone"
                  name="customerPhone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="No. Telp / WA Pelanggan (opsional, untuk kirim struk)..."
                  aria-label="Nomor telepon atau WhatsApp pelanggan"
                  className="w-full text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* Error Feedback Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="mx-3.5 mt-3 p-2.5 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs flex items-start gap-2 shrink-0"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cart Items List */}
          <div className="p-3.5 sm:p-4 space-y-2.5 flex-1">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-6 text-[#52605A]">
                <ShoppingCart className="w-7 h-7 text-[#C3C8C4] mb-1.5" />
                <p className="text-xs font-semibold text-[#18221E]">Keranjang Masih Kosong</p>
                <p className="text-[11px] mt-0.5 max-w-[220px]">
                  Klik tombol &ldquo;Tambah&rdquo; pada produk untuk memulai transaksi.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="bg-[#F8FAF9] border border-[#E2E8E5] p-2.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#18221E] leading-tight truncate">
                        {item.productName}
                      </p>
                      <p className="text-[10.5px] text-[#52605A] mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>
                          {item.variantLabel} • {formatIDR(item.unitPrice)} (Sisa: {item.maxStock})
                        </span>
                        {item.isGrosirFixed && (
                          <span className="px-1.5 py-0.5 bg-[#F5EFE6] text-[#6F5330] text-[9.5px] font-semibold uppercase">
                            Tarif Grosir Tetap
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.productId, item.variantId)}
                      aria-label={`Hapus ${item.productName} dari keranjang`}
                      className="text-[#7E8E87] hover:text-[#BA1A1A] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center border border-[#E2E8E5] bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQty(item.productId, item.variantId, -1)
                        }
                        aria-label="Kurangi jumlah"
                        className="w-7 h-7 flex items-center justify-center text-[#18221E] hover:bg-[#F1F5F3] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        id={`pos-cart-qty-${item.variantId}`}
                        name={`cartQty_${item.variantId}`}
                        type="text"
                        inputMode="numeric"
                        aria-label={`Jumlah ${item.productName} ${item.variantLabel}`}
                        value={
                          editingQty?.key === `${item.productId}-${item.variantId}`
                            ? editingQty.value
                            : String(item.quantity)
                        }
                        onFocus={(e) => {
                          e.currentTarget.select();
                          setEditingQty({
                            key: `${item.productId}-${item.variantId}`,
                            value: String(item.quantity),
                          });
                        }}
                        onChange={(e) =>
                          handleSetExactQty(item.productId, item.variantId, e.target.value)
                        }
                        onBlur={() => setEditingQty(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-11 h-7 text-center text-xs font-mono font-semibold text-[#18221E] border-x border-[#E2E8E5] bg-white focus:outline-none focus:bg-[#F8FAF9]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQty(item.productId, item.variantId, 1)
                        }
                        aria-label="Tambah jumlah"
                        className="w-7 h-7 flex items-center justify-center text-[#18221E] hover:bg-[#F1F5F3] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-headline text-sm font-bold text-[#18221E]">
                      {formatIDR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Calculator Footer */}
          <div className="p-3.5 sm:p-4 bg-[#F8FAF9] border-t border-[#E2E8E5] space-y-2.5 shrink-0">
            {/* Subtotal & Discount Summary */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#52605A]">
                <span>Subtotal ({totalUnitsInCart} unit)</span>
                <span className="font-mono font-medium text-[#18221E]">
                  {formatIDR(subtotal)}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-[#3A6B5C] font-medium">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    Diskon Jamaah ({Math.round(discountRate * 100)}% item reguler)
                  </span>
                  <span className="font-mono">-{formatIDR(discount)}</span>
                </div>
              )}

              <div className="flex justify-between items-baseline pt-1.5 border-t border-[#E2E8E5]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
                  Total Tagihan
                </span>
                <span className="font-headline text-lg sm:text-xl font-bold text-[#18221E]">
                  {formatIDR(grandTotal)}
                </span>
              </div>
            </div>

            {/* Payment Method Grid */}
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52605A] mb-1">
                Metode Pembayaran
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {paymentOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-2 border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#18221E] text-white border-[#18221E]'
                          : 'bg-white text-[#18221E] border-[#E2E8E5] hover:border-[#3A6B5C]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0 leading-tight">
                        <span className="block text-[10.5px] font-bold uppercase truncate">
                          {opt.label}
                        </span>
                        <span
                          className={`block text-[9.5px] truncate ${
                            active ? 'text-[#BEC9C3]' : 'text-[#52605A]'
                          }`}
                        >
                          {opt.sub}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cash Received & Change Calculator */}
            {paymentMethod === 'cash' && (
              <div className="bg-white border border-[#E2E8E5] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="cash-received"
                    className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A]"
                  >
                    Uang Diterima
                  </label>
                  <input
                    id="cash-received"
                    name="cashReceived"
                    type="number"
                    min={0}
                    value={cashReceivedInput}
                    onChange={(e) => setCashReceivedInput(e.target.value)}
                    placeholder="0"
                    className="w-36 h-8 px-2 text-right font-mono text-sm font-bold text-[#18221E] bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {quickCashOptions.map((val, idx) => (
                    <button
                      key={`${val}-${idx}`}
                      type="button"
                      onClick={() => setCashReceivedInput(String(val))}
                      className="py-1 px-1 bg-[#F1F5F3] hover:bg-[#3A6B5C] hover:text-white border border-[#E2E8E5] text-[10px] font-mono font-semibold text-[#18221E] transition-colors cursor-pointer truncate"
                    >
                      {idx === 0 && grandTotal > 0 ? 'Uang Pas' : formatQuickCashLabel(val)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-[#E2E8E5] text-xs">
                  <span className="text-[#52605A] font-medium">Kembalian</span>
                  {isCashShort ? (
                    <span className="font-mono font-semibold text-[#BA1A1A]">
                      Kurang {formatIDR(grandTotal - numericCashReceived)}
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-[#3A6B5C] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {formatIDR(changeAmount)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Notes (compact) */}
            <input
              id="pos-order-notes"
              name="orderNotes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan pesanan (opsional)..."
              aria-label="Catatan pesanan"
              className="w-full h-8 px-2.5 bg-white border border-[#E2E8E5] text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none focus:border-[#3A6B5C]"
            />

            {/* Primary Checkout Button */}
            <button
              type="button"
              onClick={() => void handleCheckout()}
              disabled={cart.length === 0 || isProcessingCheckout}
              className={`w-full h-11 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
                cart.length === 0 || isProcessingCheckout
                  ? 'bg-[#E2E8E5] text-[#7E8E87] cursor-not-allowed'
                  : 'bg-[#3A6B5C] hover:bg-[#2E5649] text-white cursor-pointer'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>
                {isProcessingCheckout
                  ? 'Memproses Transaksi...'
                  : 'Selesaikan Transaksi & Struk (F9)'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* Digital Receipt Modal */}
      <ReceiptModal
        transaction={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />

      {/* Confirm Clear Cart Modal */}
      <ConfirmModal
        isOpen={clearCartModalOpen}
        variant="warning"
        icon="delete"
        title="Kosongkan Keranjang Kasir"
        message={`Hapus seluruh ${totalUnitsInCart} item dari keranjang kasir?`}
        description="Daftar belanja yang sedang disusun akan dibersihkan, sementara stok produk tidak berubah."
        confirmLabel="Ya, Kosongkan"
        onCancel={() => setClearCartModalOpen(false)}
        onConfirm={() => {
          handleClearCart();
          setClearCartModalOpen(false);
        }}
      />
    </div>
  );
};
