import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { CartItem, ProductCategory, TransactionRecord } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { calculatePosPricing } from '../../utils/pricing';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { FlattenedPosItem, PosCatalogPanel } from '../../components/pos/PosCatalogPanel';
import { PosCartPanel } from '../../components/pos/PosCartPanel';
import { flattenProductVariants } from '../../utils/stockUtils';
import { usePosDraft } from '../../hooks/usePosDraft';
import { usePosShortcuts } from '../../hooks/usePosShortcuts';

export const PosTerminalPage: React.FC = () => {
  const { products, currentUser, completeCheckout } = useStore();
  const { toast } = useToast();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const {
    cart,
    setCart,
    pricingMode,
    setPricingMode,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    notes,
    setNotes,
    paymentMethod,
    setPaymentMethod,
    clearDraft,
  } = usePosDraft(currentUser?.id);
  const [cashReceivedInput, setCashReceivedInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<TransactionRecord | null>(null);
  const [clearCartModalOpen, setClearCartModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'catalog' | 'cart'>('catalog');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);

  // Flatten products into sellable SKU variants
  const posItems = useMemo<FlattenedPosItem[]>(
    () =>
      flattenProductVariants(products).map(({ product: p, variant: v }) => ({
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
      })),
    [products]
  );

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
  const { totalUnits: totalUnitsInCart, grandTotal } = pricing;

  const numericCashReceived = parseInt(cashReceivedInput.replace(/\D/g, '') || '0', 10) || 0;
  const changeAmount =
    paymentMethod === 'cash' ? Math.max(0, numericCashReceived - grandTotal) : 0;
  const isCashShort =
    paymentMethod === 'cash' && cart.length > 0 && numericCashReceived < grandTotal;

  const cartRef = useRef<CartItem[]>(cart);
  const isProcessingCheckoutRef = useRef(isProcessingCheckout);
  const toastRef = useRef(toast);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    isProcessingCheckoutRef.current = isProcessingCheckout;
  }, [isProcessingCheckout]);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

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
  }, [posItems, setCart]);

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

  const handleCommitExactQty = (
    productId: string,
    variantId: string,
    parsed: number
  ): number | null => {
    setErrorMsg('');
    const target = cart.find(
      (i) => i.productId === productId && i.variantId === variantId
    );
    if (!target) return null;

    if (parsed <= 0) {
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: 1 }
            : item
        )
      );
      return 1;
    }

    if (parsed > target.maxStock) {
      const clamped = Math.max(1, target.maxStock);
      const msg = `Stok "${target.productName} (${target.variantLabel})" tersisa ${target.maxStock} unit.`;
      setErrorMsg(msg);
      toast.warning(msg, { title: 'Batas Stok Tercapai', replaceKey: 'pos-cart' });
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: clamped }
            : item
        )
      );
      return clamped;
    }

    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: parsed }
          : item
      )
    );
    return parsed;
  };

  const handleClearCart = () => {
    clearDraft();
    setCashReceivedInput('');
    setErrorMsg('');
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
        clearDraft();
        setCashReceivedInput('');
        toast.success(
          `Faktur ${res.transaction.invoiceNumber} (${formatIDR(res.transaction.total)}) berhasil diproses.`,
          { title: 'Transaksi Selesai' }
        );
      }
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  usePosShortcuts({
    searchInputRef,
    isBlocked: clearCartModalOpen || Boolean(activeReceipt) || isProcessingCheckout,
    onCheckout: handleCheckout,
  });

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
        <PosCatalogPanel
          visibleOnMobile={mobileTab === 'catalog'}
          searchInputRef={searchInputRef}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          filteredItems={filteredItems}
          categoryCounts={categoryCounts}
          cart={cart}
          onAddToCart={handleAddToCart}
        />

        <PosCartPanel
          visibleOnMobile={mobileTab === 'cart'}
          cart={cart}
          pricing={pricing}
          pricingMode={pricingMode}
          onPricingModeChange={setPricingMode}
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          customerPhone={customerPhone}
          onCustomerPhoneChange={setCustomerPhone}
          notes={notes}
          onNotesChange={setNotes}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          cashReceivedInput={cashReceivedInput}
          onCashReceivedChange={setCashReceivedInput}
          numericCashReceived={numericCashReceived}
          changeAmount={changeAmount}
          isCashShort={isCashShort}
          errorMsg={errorMsg}
          isProcessingCheckout={isProcessingCheckout}
          onRequestClearCart={() => setClearCartModalOpen(true)}
          onUpdateQty={handleUpdateQty}
          onCommitExactQty={handleCommitExactQty}
          onRemoveItem={handleRemoveItem}
          onCheckout={() => void handleCheckout()}
        />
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
