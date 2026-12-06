import React, { useState, useEffect, Suspense, lazy, startTransition } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { HeroSection } from '../components/sections/HeroSection';
import { TrustMetrics } from '../components/sections/TrustMetrics';
import { ProductCatalog } from '../components/sections/ProductCatalog';

// Asynchronous Below-The-Fold Sections
// Dynamically imported on user interaction (scroll, touch, mousemove) to guarantee minimal TBT on Landing Page
const PackageBundles = lazy(() =>
  import('../components/sections/PackageBundles').then((m) => ({ default: m.PackageBundles }))
);
const BentoAdvantages = lazy(() =>
  import('../components/sections/BentoAdvantages').then((m) => ({ default: m.BentoAdvantages }))
);
const OrderSteps = lazy(() =>
  import('../components/sections/OrderSteps').then((m) => ({ default: m.OrderSteps }))
);
const Testimonials = lazy(() =>
  import('../components/sections/Testimonials').then((m) => ({ default: m.Testimonials }))
);
const FAQSection = lazy(() =>
  import('../components/sections/FAQSection').then((m) => ({ default: m.FAQSection }))
);
const FinalCTA = lazy(() =>
  import('../components/sections/FinalCTA').then((m) => ({ default: m.FinalCTA }))
);
const Footer = lazy(() =>
  import('../components/layout/Footer').then((m) => ({ default: m.Footer }))
);
const FloatingActions = lazy(() =>
  import('../components/ui/FloatingActions').then((m) => ({ default: m.FloatingActions }))
);

export const LandingPage: React.FC = () => {
  const [catalogReady, setCatalogReady] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.location.hash && window.location.hash !== '#');
  });
  const [renderBelowFold, setRenderBelowFold] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.location.hash && window.location.hash !== '#');
  });
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.location.hash && window.location.hash !== '#'
      ? window.location.hash
      : null;
  });

  useEffect(() => {
    if (catalogReady) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        startTransition(() => {
          setCatalogReady(true);
        });
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [catalogReady]);

  useEffect(() => {
    const handleUserInteraction = () => {
      setCatalogReady(true);
      setRenderBelowFold(true);
    };

    const handleHashChange = () => {
      if (window.location.hash && window.location.hash !== '#') {
        setCatalogReady(true);
        setRenderBelowFold(true);
        setPendingAnchor(window.location.hash);
      }
    };

    const handleAnchorEvent = (e: Event) => {
      const custom = e as CustomEvent<{ href?: string }>;
      const href = custom.detail?.href;
      if (href && href.startsWith('#')) {
        setCatalogReady(true);
        setRenderBelowFold(true);
        setPendingAnchor(href);
      }
    };

    window.addEventListener('scroll', handleUserInteraction, { passive: true, once: true });
    window.addEventListener('touchstart', handleUserInteraction, { passive: true, once: true });
    window.addEventListener('keydown', handleUserInteraction, { passive: true, once: true });
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('alfaratha:scroll-to-anchor', handleAnchorEvent);

    // Fallback: mount bottom sections well after initial critical render
    const timer = setTimeout(handleUserInteraction, 10000);

    return () => {
      window.removeEventListener('scroll', handleUserInteraction);
      window.removeEventListener('touchstart', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('alfaratha:scroll-to-anchor', handleAnchorEvent);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!pendingAnchor || !renderBelowFold) return;
    let attempts = 0;
    const maxAttempts = 20;
    let timerId: number | null = null;

    const tryScroll = () => {
      const el = document.querySelector(pendingAnchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        setPendingAnchor(null);
        return;
      }
      attempts += 1;
      if (attempts < maxAttempts) {
        timerId = window.setTimeout(tryScroll, 50);
      } else {
        setPendingAnchor(null);
      }
    };

    tryScroll();

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [pendingAnchor, renderBelowFold]);

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#18221E] flex flex-col antialiased selection:bg-[#B9EEDA] selection:text-[#18221E]">
      {/* 1. Critical Header, Hero & Product Catalog */}
      <Navbar />

      <main className="flex-grow">
        <HeroSection />
        <TrustMetrics />
        {catalogReady ? (
          <ProductCatalog />
        ) : (
          <section
            id="katalog-produk"
            aria-label="Memuat katalog produk Alfaratha"
            className="w-full border-b border-[#E2E8E5] bg-[#F8FAF9] py-8 lg:py-12 min-h-[520px]"
          />
        )}

        {/* 2. Deep Below-The-Fold Sections Mounted On Demand */}
        {renderBelowFold && (
          <Suspense fallback={null}>
            <PackageBundles />
            <BentoAdvantages />
            <OrderSteps />

            <section
              className="w-full border-b border-[#E2E8E5] bg-[#F8FAF9] py-8 lg:py-12 scroll-mt-16 lg:scroll-mt-20"
              id="faq-testimoni"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
                  <Testimonials />
                  <FAQSection />
                </div>
              </div>
            </section>

            <FinalCTA />
          </Suspense>
        )}
      </main>

      {/* 3. Deferred Footer & Floating Actions */}
      {renderBelowFold && (
        <Suspense fallback={null}>
          <Footer />
          <FloatingActions />
        </Suspense>
      )}
    </div>
  );
};
