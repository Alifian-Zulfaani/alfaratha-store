import React, { useState, useMemo, useCallback } from 'react';
import {
  Gift,
  MessageSquareQuote,
  HelpCircle,
  LayoutTemplate,
  ListChecks,
  Store,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActionResult, useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { CmsFaqItem, CmsPackageBundle, CmsTestimonial } from '../../types';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { useBeforeUnloadWarning } from '../../hooks/useUnsavedChanges';
import { BundlesTabView } from '../../components/cms/BundlesTabView';
import { TestimonialsTabView } from '../../components/cms/TestimonialsTabView';
import { FaqsTabView } from '../../components/cms/FaqsTabView';
import { PackageBundleModal } from '../../components/cms/PackageBundleModal';
import { TestimonialModal } from '../../components/cms/TestimonialModal';
import { FaqModal } from '../../components/cms/FaqModal';
import { HeroAndStrengthsEditor } from '../../components/cms/HeroAndStrengthsEditor';
import { StepsAndCtaEditor } from '../../components/cms/StepsAndCtaEditor';
import { GeneralContactEditor } from '../../components/cms/GeneralContactEditor';

type CmsTabKey =
  | 'bundles'
  | 'testimonials'
  | 'faqs'
  | 'hero'
  | 'steps'
  | 'general';

export const ContentCmsPage: React.FC = () => {
  const { toast } = useToast();
  const {
    packageBundles,
    testimonials,
    faqs,
    savePackageBundle,
    deletePackageBundle,
    saveTestimonial,
    deleteTestimonial,
    saveFaq,
    deleteFaq,
  } = useStore();

  const [activeTab, setActiveTab] = useState<CmsTabKey>('bundles');
  const [hasUnsavedSectionChanges, setHasUnsavedSectionChanges] = useState(false);
  const [pendingTabSwitch, setPendingTabSwitch] = useState<CmsTabKey | null>(null);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    setHasUnsavedSectionChanges(dirty);
  }, []);

  const handleRequestTabSwitch = (nextTab: CmsTabKey) => {
    if (nextTab === activeTab) return;
    if (hasUnsavedSectionChanges) {
      setPendingTabSwitch(nextTab);
      return;
    }
    setActiveTab(nextTab);
  };

  useBeforeUnloadWarning(hasUnsavedSectionChanges);

  const [bundleModalOpen, setBundleModalOpen] = useState(false);
  const [editBundleTarget, setEditBundleTarget] = useState<CmsPackageBundle | null>(null);

  const [testiModalOpen, setTestiModalOpen] = useState(false);
  const [editTestiTarget, setEditTestiTarget] = useState<CmsTestimonial | null>(null);

  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editFaqTarget, setEditFaqTarget] = useState<CmsFaqItem | null>(null);

  const [deleteDialog, setDeleteDialog] = useState<{
    kind: 'bundle' | 'testimonial' | 'faq';
    id: string;
    label: string;
  } | null>(null);

  const activeBundleIds = useMemo(
    () =>
      new Set(
        packageBundles
          .filter((b) => b.isActive)
          .slice(0, 3)
          .map((b) => b.id)
      ),
    [packageBundles]
  );

  const activeTestiIds = useMemo(
    () =>
      new Set(
        testimonials
          .filter((t) => t.isPublished)
          .slice(0, 2)
          .map((t) => t.id)
      ),
    [testimonials]
  );

  const activeFaqIds = useMemo(
    () =>
      new Set(
        faqs
          .filter((f) => f.isPublished)
          .slice(0, 4)
          .map((f) => f.id)
      ),
    [faqs]
  );

  const tabs: { key: CmsTabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'bundles', label: `Paket Oleh-Oleh (${packageBundles.length})`, icon: Gift },
    { key: 'testimonials', label: `Testimoni (${testimonials.length})`, icon: MessageSquareQuote },
    { key: 'faqs', label: `FAQ (${faqs.length})`, icon: HelpCircle },
    { key: 'hero', label: 'Hero & Keunggulan', icon: LayoutTemplate },
    { key: 'steps', label: 'Alur & Header', icon: ListChecks },
    { key: 'general', label: 'Toko & Kontak', icon: Store },
  ];

  const handleConfirmDelete = async () => {
    if (!deleteDialog) return;
    const target = deleteDialog;
    const res =
      target.kind === 'bundle'
        ? await deletePackageBundle(target.id)
        : target.kind === 'testimonial'
        ? await deleteTestimonial(target.id)
        : await deleteFaq(target.id);

    if (!res.ok) {
      toast.error(res.error || `Gagal menghapus "${target.label}".`, {
        title: 'Gagal Hapus Konten',
      });
    } else {
      toast.success(`"${target.label}" berhasil dihapus dari etalase.`, {
        title: 'Konten Dihapus',
      });
    }
    setDeleteDialog(null);
  };

  const runCmsToggle = async (options: {
    action: () => Promise<ActionResult>;
    errorFallback: string;
    successTitle: string;
    successMessage: string;
    replaceKey: string;
  }) => {
    const res = await options.action();
    if (!res.ok) {
      toast.error(res.error || options.errorFallback, {
        title: 'Gagal Ubah Status',
      });
      return;
    }
    toast.success(options.successMessage, {
      title: options.successTitle,
      replaceKey: options.replaceKey,
    });
  };

  const handleToggleBundleActive = (pkg: CmsPackageBundle) => {
    const nextActive = !pkg.isActive;
    return runCmsToggle({
      action: () => savePackageBundle({ ...pkg, isActive: nextActive }),
      errorFallback: 'Gagal memperbarui status paket.',
      successTitle: 'Status Paket Diperbarui',
      successMessage: `${pkg.name} ${nextActive ? 'ditayangkan di etalase' : 'disimpan sebagai draft'}.`,
      replaceKey: `cms-pkg-${pkg.id}`,
    });
  };

  const handleToggleTestimonialPublish = (rev: CmsTestimonial) => {
    const nextPub = !rev.isPublished;
    return runCmsToggle({
      action: () => saveTestimonial({ ...rev, isPublished: nextPub }),
      errorFallback: 'Gagal memperbarui status testimoni.',
      successTitle: 'Status Testimoni Diperbarui',
      successMessage: `Testimoni ${rev.author} ${nextPub ? 'ditayangkan di etalase' : 'dijadikan draft'}.`,
      replaceKey: `cms-testi-${rev.id}`,
    });
  };

  const handleToggleFaqPublish = (faq: CmsFaqItem) => {
    const nextPub = !faq.isPublished;
    return runCmsToggle({
      action: () => saveFaq({ ...faq, isPublished: nextPub }),
      errorFallback: 'Gagal memperbarui status FAQ.',
      successTitle: 'Status FAQ Diperbarui',
      successMessage: `FAQ ${nextPub ? 'ditayangkan di etalase' : 'dijadikan draft'}.`,
      replaceKey: `cms-faq-${faq.id}`,
    });
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 flex-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#3A6B5C] mb-1">
            <span className="w-1.5 h-1.5 bg-[#3A6B5C]" />
            <span>CMS Halaman Publik (Supabase Realtime)</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-[#18221E] tracking-tight">
            Konten Etalase Toko
          </h1>
          <p className="text-xs sm:text-sm text-[#52605A] mt-0.5">
            Kelola Paket Oleh-Oleh, Testimoni, FAQ, teks Hero, keunggulan, dan kontak WhatsApp dengan batas layout terkunci aman.
          </p>
        </div>

        <Link
          to="/"
          className="h-10 px-4 bg-white hover:bg-[#F1F5F3] border border-[#E2E8E5] text-[#18221E] text-xs font-semibold flex items-center justify-center gap-2 transition-colors shrink-0 w-full sm:w-auto"
        >
          <span>Lihat Etalase Live</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#3A6B5C]" />
        </Link>
      </div>

      {/* Responsive Tab Strip */}
      <div className="bg-white border border-[#E2E8E5] p-2">
        <div
          role="tablist"
          aria-label="Bagian editor CMS etalase"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                id={`cms-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="cms-active-tabpanel"
                onClick={() => handleRequestTabSwitch(tab.key)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#18221E] text-white border-[#18221E]'
                    : 'bg-[#F8FAF9] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E] hover:text-[#18221E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {active && hasUnsavedSectionChanges && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                    title="Ada perubahan belum disimpan"
                    aria-label="Ada perubahan belum disimpan"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div id="cms-active-tabpanel" role="tabpanel" aria-labelledby={`cms-tab-${activeTab}`}>
      {/* TAB 1: PACKAGE BUNDLES */}
      {activeTab === 'bundles' && (
        <BundlesTabView
          packageBundles={packageBundles}
          activeBundleIds={activeBundleIds}
          onAdd={() => {
            setEditBundleTarget(null);
            setBundleModalOpen(true);
          }}
          onEdit={(pkg) => {
            setEditBundleTarget(pkg);
            setBundleModalOpen(true);
          }}
          onToggleActive={(pkg) => void handleToggleBundleActive(pkg)}
          onDelete={(pkg) => setDeleteDialog({ kind: 'bundle', id: pkg.id, label: pkg.name })}
        />
      )}

      {/* TAB 2: TESTIMONIALS */}
      {activeTab === 'testimonials' && (
        <TestimonialsTabView
          testimonials={testimonials}
          activeTestiIds={activeTestiIds}
          onAdd={() => {
            setEditTestiTarget(null);
            setTestiModalOpen(true);
          }}
          onEdit={(rev) => {
            setEditTestiTarget(rev);
            setTestiModalOpen(true);
          }}
          onTogglePublish={(rev) => void handleToggleTestimonialPublish(rev)}
          onDelete={(rev) => setDeleteDialog({ kind: 'testimonial', id: rev.id, label: rev.author })}
        />
      )}

      {/* TAB 3: FAQS */}
      {activeTab === 'faqs' && (
        <FaqsTabView
          faqs={faqs}
          activeFaqIds={activeFaqIds}
          onAdd={() => {
            setEditFaqTarget(null);
            setFaqModalOpen(true);
          }}
          onEdit={(faq) => {
            setEditFaqTarget(faq);
            setFaqModalOpen(true);
          }}
          onTogglePublish={(faq) => void handleToggleFaqPublish(faq)}
          onDelete={(faq) => setDeleteDialog({ kind: 'faq', id: faq.id, label: faq.question })}
        />
      )}

      {/* TAB 4: HERO, TRUST METRICS & BENTO */}
      {activeTab === 'hero' && <HeroAndStrengthsEditor onDirtyChange={handleDirtyChange} />}

      {/* TAB 5: ORDER STEPS, FINAL CTA & SECTION HEADERS */}
      {activeTab === 'steps' && <StepsAndCtaEditor onDirtyChange={handleDirtyChange} />}

      {/* TAB 6: STORE GENERAL & CONTACT */}
      {activeTab === 'general' && <GeneralContactEditor onDirtyChange={handleDirtyChange} />}
      </div>

      {/* Modals */}
      <PackageBundleModal
        isOpen={bundleModalOpen}
        editTarget={editBundleTarget}
        nextSortOrder={packageBundles.length}
        onClose={() => {
          setBundleModalOpen(false);
          setEditBundleTarget(null);
        }}
      />

      <TestimonialModal
        isOpen={testiModalOpen}
        editTarget={editTestiTarget}
        nextSortOrder={testimonials.length}
        onClose={() => {
          setTestiModalOpen(false);
          setEditTestiTarget(null);
        }}
      />

      <FaqModal
        isOpen={faqModalOpen}
        editTarget={editFaqTarget}
        nextSortOrder={faqs.length}
        onClose={() => {
          setFaqModalOpen(false);
          setEditFaqTarget(null);
        }}
      />

      <ConfirmModal
        isOpen={!!deleteDialog}
        variant="danger"
        icon="delete"
        title="Konfirmasi Hapus Konten"
        message={`Hapus "${deleteDialog?.label || ''}" dari database?`}
        description="Konten yang dihapus akan langsung hilang dari etalase publik Alfaratha Store."
        confirmLabel="Ya, Hapus"
        onCancel={() => setDeleteDialog(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ConfirmModal
        isOpen={Boolean(pendingTabSwitch)}
        variant="warning"
        icon="warning"
        title="Perubahan Belum Disimpan"
        message="Ada perubahan pada editor ini yang belum disimpan ke database."
        description="Jika berpindah tab sekarang, perubahan yang belum disimpan pada tab ini akan dibuang."
        confirmLabel="Buang & Pindah Tab"
        cancelLabel="Tetap di Tab Ini"
        onCancel={() => setPendingTabSwitch(null)}
        onConfirm={() => {
          if (pendingTabSwitch) {
            setHasUnsavedSectionChanges(false);
            setActiveTab(pendingTabSwitch);
          }
          setPendingTabSwitch(null);
        }}
      />
    </div>
  );
};
