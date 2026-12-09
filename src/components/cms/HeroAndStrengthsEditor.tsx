import React, { useState, useMemo, useId } from 'react';
import { RefreshCw } from 'lucide-react';
import { SiteContentBundle, SiteSectionKey } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ImagePickerField } from '../ui/ImagePickerField';
import { formatIDR } from '../../utils/whatsapp';
import { useCmsSectionSaver } from '../../hooks/useCmsSectionSaver';
import { useReportDirtyState } from '../../hooks/useUnsavedChanges';
import {
  LabeledInput,
  LabeledTextarea,
  SaveBanner,
  SectionFormCard,
  SiteSectionEditorProps,
} from './CmsFormPrimitives';

interface HeroAndStrengthsFormProps {
  initialHero: SiteContentBundle['hero'];
  initialMetrics: SiteContentBundle['trustMetrics'];
  initialBento: SiteContentBundle['bentoAdvantages'];
  savingKey: SiteSectionKey | null;
  savedMsg: string;
  errorMsg: string;
  onDirtyChange?: (isDirty: boolean) => void;
  onSaveSection: <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string,
    isBlocked?: boolean
  ) => void;
}

const HeroAndStrengthsForm: React.FC<HeroAndStrengthsFormProps> = ({
  initialHero,
  initialMetrics,
  initialBento,
  savingKey,
  savedMsg,
  errorMsg,
  onDirtyChange,
  onSaveSection,
}) => {
  const { products } = useStore();
  const { toast } = useToast();
  const [hero, setHero] = useState(initialHero);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [bento, setBento] = useState(initialBento);
  const [syncProductId, setSyncProductId] = useState('');
  const [isHeroImageUploading, setIsHeroImageUploading] = useState(false);

  const syncSelectId = useId();

  const defaultSyncProductId = useMemo(() => {
    if (products.length === 0) return '';
    const matched = products.find((p) =>
      p.name.toLowerCase().includes(hero.showcaseTitle.trim().toLowerCase())
    );
    return (matched || products[0]).id;
  }, [products, hero.showcaseTitle]);

  const selectedSyncProductId = syncProductId || defaultSyncProductId;

  const isDirty = useMemo(
    () =>
      JSON.stringify(hero) !== JSON.stringify(initialHero) ||
      JSON.stringify(metrics) !== JSON.stringify(initialMetrics) ||
      JSON.stringify(bento) !== JSON.stringify(initialBento),
    [hero, metrics, bento, initialHero, initialMetrics, initialBento]
  );

  useReportDirtyState(isDirty, onDirtyChange);

  const handleSyncShowcaseFromProduct = () => {
    const prod = products.find((p) => p.id === selectedSyncProductId);
    if (!prod || prod.variants.length === 0) return;
    const refVariant =
      prod.variants[prod.defaultVariantIndex ?? 0] || prod.variants[0];
    const minPrice = Math.min(...prod.variants.map((v) => v.price));
    setHero((prev) => ({
      ...prev,
      showcaseTitle: prod.name.slice(0, 45),
      showcaseLocation: prod.origin.slice(0, 35),
      showcaseImageUrl: prod.imageUrl,
      showcaseRating: prod.rating.toFixed(1),
      showcaseReviewCount: `(${prod.reviewsCount}+ ulasan)`,
      showcaseDescription: prod.description.slice(0, 180),
      showcasePriceValue: formatIDR(minPrice),
      showcasePriceUnit: `/ ${refVariant.label}`,
    }));
    toast.info(`Kartu showcase disinkronkan dari "${prod.name}". Jangan lupa klik Simpan.`, {
      title: 'Showcase Disinkronkan',
      durationMs: 3200,
    });
  };

  const handleSave = <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => onSaveSection(e, key, data, label, isHeroImageUploading);

  return (
    <div className="space-y-5">
      <SaveBanner savedMsg={savedMsg} errorMsg={errorMsg} />

      {/* 1. Hero & Showcase */}
      <SectionFormCard
        title="Hero Banner & Kartu Showcase Produk Utama"
        subtitle="Tampil pertama kali saat pengunjung membuka website."
        saving={savingKey === 'hero'}
        submitDisabled={isHeroImageUploading}
        onSubmit={(e) => void handleSave(e, 'hero', hero, 'Hero & Kartu Sorotan')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LabeledInput
            className="sm:col-span-2"
            label="Label Badge Atas (Eyebrow)"
            name="heroBadgeText"
            labelSize="sm"
            maxLength={75}
            required
            value={hero.badgeText}
            onChange={(val) => setHero({ ...hero, badgeText: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledInput
            label="Judul Utama (Awalan)"
            name="heroTitlePrefix"
            labelSize="sm"
            maxLength={65}
            required
            value={hero.titlePrefix}
            onChange={(val) => setHero({ ...hero, titlePrefix: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledInput
            label="Judul Sorotan Berwarna Hijau"
            name="heroTitleHighlight"
            labelSize="sm"
            maxLength={35}
            required
            value={hero.titleHighlight}
            onChange={(val) => setHero({ ...hero, titleHighlight: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledTextarea
            className="sm:col-span-2"
            label="Paragraf Deskripsi Hero (Max 240 kar)"
            name="heroDescription"
            labelSize="sm"
            rows={2}
            maxLength={240}
            required
            value={hero.description}
            onChange={(val) => setHero({ ...hero, description: val })}
            textareaClassName="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledInput
            label="Label Tombol Katalog (Kiri)"
            name="heroPrimaryCtaLabel"
            labelSize="sm"
            maxLength={32}
            required
            value={hero.primaryCtaLabel}
            onChange={(val) => setHero({ ...hero, primaryCtaLabel: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledInput
            label="Label Tombol WhatsApp (Kanan)"
            name="heroSecondaryCtaLabel"
            labelSize="sm"
            maxLength={32}
            required
            value={hero.secondaryCtaLabel}
            onChange={(val) => setHero({ ...hero, secondaryCtaLabel: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <LabeledInput
            className="sm:col-span-2"
            label="Pesan WhatsApp Otomatis Tombol Sekunder Hero"
            name="heroSecondaryCtaMessage"
            labelSize="sm"
            maxLength={180}
            value={hero.secondaryCtaMessage}
            onChange={(val) => setHero({ ...hero, secondaryCtaMessage: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />

          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([0, 1, 2] as const).map((idx) => (
              <LabeledInput
                key={idx}
                label={`Micro Proof #${idx + 1}`}
                name={`heroProofItem_${idx + 1}`}
                labelSize="sm"
                maxLength={28}
                required
                value={hero.proofItems[idx]}
                onChange={(val) => {
                  const next: [string, string, string] = [...hero.proofItems] as [
                    string,
                    string,
                    string,
                  ];
                  next[idx] = val;
                  setHero({ ...hero, proofItems: next });
                }}
                inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            ))}
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-[#E2E8E5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3A6B5C]">
                Kartu Showcase Hero (Sisi Kanan)
              </p>

              {products.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <label htmlFor={syncSelectId} className="sr-only">
                    Pilih produk untuk sinkronisasi kartu showcase hero
                  </label>
                  <select
                    id={syncSelectId}
                    name="showcaseSyncProductId"
                    value={selectedSyncProductId}
                    onChange={(e) => setSyncProductId(e.target.value)}
                    className="h-8 px-2 bg-[#F8FAF9] border border-[#E2E8E5] text-[11px] text-[#18221E] max-w-[200px]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSyncShowcaseFromProduct}
                    className="h-8 px-2.5 bg-[#E6EFEA] hover:bg-[#3A6B5C] hover:text-white text-[#2C5246] border border-[#3A6B5C]/30 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Tarik Data Katalog</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LabeledInput
                label="Badge Kiri"
                name="heroShowcaseBadge"
                maxLength={25}
                value={hero.showcaseBadge}
                onChange={(val) => setHero({ ...hero, showcaseBadge: val })}
              />
              <LabeledInput
                label="Status Kanan"
                name="heroShowcaseStatus"
                maxLength={20}
                value={hero.showcaseStatus}
                onChange={(val) => setHero({ ...hero, showcaseStatus: val })}
              />

              <div className="sm:col-span-2">
                <ImagePickerField
                  label="Foto Kartu Showcase Hero"
                  folder="hero"
                  value={hero.showcaseImageUrl}
                  onChange={(nextUrl) => setHero({ ...hero, showcaseImageUrl: nextUrl })}
                  onUploadingChange={setIsHeroImageUploading}
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <LabeledInput
                  label="Judul Produk Showcase"
                  name="heroShowcaseTitle"
                  maxLength={45}
                  value={hero.showcaseTitle}
                  onChange={(val) => setHero({ ...hero, showcaseTitle: val })}
                />
                <LabeledInput
                  label="Asal / Origin Pin"
                  name="heroShowcaseLocation"
                  maxLength={35}
                  value={hero.showcaseLocation}
                  onChange={(val) => setHero({ ...hero, showcaseLocation: val })}
                />
                <LabeledInput
                  label="Harga Mulai (Teks)"
                  name="heroShowcasePriceValue"
                  maxLength={25}
                  value={hero.showcasePriceValue}
                  onChange={(val) => setHero({ ...hero, showcasePriceValue: val })}
                />
                <LabeledInput
                  label="Label Harga Kiri"
                  name="heroShowcasePriceLabel"
                  maxLength={25}
                  value={hero.showcasePriceLabel}
                  onChange={(val) => setHero({ ...hero, showcasePriceLabel: val })}
                />
                <LabeledInput
                  label="Satuan Harga Showcase"
                  name="heroShowcasePriceUnit"
                  maxLength={25}
                  value={hero.showcasePriceUnit}
                  onChange={(val) => setHero({ ...hero, showcasePriceUnit: val })}
                />
                <LabeledInput
                  label="Tombol Aksi Showcase"
                  name="heroShowcaseCtaLabel"
                  maxLength={25}
                  value={hero.showcaseCtaLabel}
                  onChange={(val) => setHero({ ...hero, showcaseCtaLabel: val })}
                />
                <LabeledInput
                  label="Rating Showcase"
                  name="heroShowcaseRating"
                  maxLength={10}
                  value={hero.showcaseRating}
                  onChange={(val) => setHero({ ...hero, showcaseRating: val })}
                  inputClassName="w-full h-9 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                />
                <LabeledInput
                  className="sm:col-span-2"
                  label="Label Jumlah Ulasan"
                  name="heroShowcaseReviewCount"
                  maxLength={30}
                  value={hero.showcaseReviewCount}
                  onChange={(val) => setHero({ ...hero, showcaseReviewCount: val })}
                />
                <LabeledTextarea
                  className="sm:col-span-3"
                  label="Deskripsi Kartu Showcase Hero"
                  name="heroShowcaseDescription"
                  rows={2}
                  maxLength={180}
                  value={hero.showcaseDescription}
                  onChange={(val) => setHero({ ...hero, showcaseDescription: val })}
                />
              </div>
            </div>
          </div>
        </div>
      </SectionFormCard>

      {/* 2. Trust Metrics (Fixed 4 Cards) */}
      <SectionFormCard
        title="4 Kartu Metrik Kepercayaan (Bawah Hero)"
        subtitle="Susunan dikunci 4 kartu simetris agar proporsional di desktop maupun 2x2 di mobile."
        saving={savingKey === 'trustMetrics'}
        onSubmit={(e) => void handleSave(e, 'trustMetrics', metrics, 'Metrik Kepercayaan')}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {metrics.items.map((item, idx) => (
            <div key={idx} className="p-3.5 bg-[#F8FAF9] border border-[#E2E8E5] space-y-2.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#3A6B5C]">
                Kartu #{idx + 1}
              </span>
              <LabeledInput
                label={`Label Atas Metrik #${idx + 1}`}
                name={`metricBadge_${idx + 1}`}
                srOnlyLabel
                maxLength={28}
                required
                placeholder="Label Kecil Atas"
                value={item.badge}
                onChange={(val) => {
                  const next = [...metrics.items] as typeof metrics.items;
                  next[idx] = { ...item, badge: val };
                  setMetrics({ items: next });
                }}
                inputClassName="w-full h-9 px-2.5 bg-white border border-[#E2E8E5] text-xs"
              />
              <LabeledInput
                label={`Judul Metrik #${idx + 1}`}
                name={`metricTitle_${idx + 1}`}
                srOnlyLabel
                maxLength={32}
                required
                placeholder="Judul Utama"
                value={item.title}
                onChange={(val) => {
                  const next = [...metrics.items] as typeof metrics.items;
                  next[idx] = { ...item, title: val };
                  setMetrics({ items: next });
                }}
                inputClassName="w-full h-9 px-2.5 bg-white border border-[#E2E8E5] text-sm font-semibold"
              />
              <LabeledTextarea
                label={`Deskripsi Metrik #${idx + 1}`}
                name={`metricDesc_${idx + 1}`}
                srOnlyLabel
                rows={2}
                maxLength={105}
                required
                value={item.desc}
                onChange={(val) => {
                  const next = [...metrics.items] as typeof metrics.items;
                  next[idx] = { ...item, desc: val };
                  setMetrics({ items: next });
                }}
                textareaClassName="w-full p-2.5 bg-white border border-[#E2E8E5] text-xs"
              />
            </div>
          ))}
        </div>
      </SectionFormCard>

      {/* 3. Bento Advantages (Fixed 4 Cards) */}
      <SectionFormCard
        title="Standar Mutu (4 Kartu Bento Asimetris)"
        subtitle="Layout 7:5 & 5:7 tetap terkunci untuk menjaga ritme visual halaman depan."
        saving={savingKey === 'bentoAdvantages'}
        onSubmit={(e) => void handleSave(e, 'bentoAdvantages', bento, 'Standar Mutu')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-2 border-b border-[#E2E8E5]">
          <LabeledInput
            label="Eyebrow"
            name="bentoEyebrow"
            maxLength={35}
            value={bento.eyebrow}
            onChange={(val) => setBento({ ...bento, eyebrow: val })}
          />
          <LabeledInput
            label="Judul Section"
            name="bentoHeading"
            maxLength={55}
            value={bento.heading}
            onChange={(val) => setBento({ ...bento, heading: val })}
          />
          <LabeledInput
            label="Subjudul Kanan"
            name="bentoSubtitle"
            maxLength={100}
            value={bento.subtitle}
            onChange={(val) => setBento({ ...bento, subtitle: val })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bento.cards.map((card, idx) => (
            <div key={idx} className="p-3.5 bg-[#F8FAF9] border border-[#E2E8E5] space-y-2.5">
              <div className="flex justify-between items-center gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#3A6B5C]">
                  Bento #{idx + 1}
                </span>
                <LabeledInput
                  label={`Tag Bento #${idx + 1}`}
                  name={`bentoTag_${idx + 1}`}
                  srOnlyLabel
                  maxLength={24}
                  value={card.tag}
                  onChange={(val) => {
                    const next = [...bento.cards] as typeof bento.cards;
                    next[idx] = { ...card, tag: val };
                    setBento({ ...bento, cards: next });
                  }}
                  inputClassName="h-7 px-2 bg-white border border-[#E2E8E5] text-[10.5px] font-semibold w-40 text-right"
                />
              </div>
              <LabeledInput
                label={`Judul Bento #${idx + 1}`}
                name={`bentoTitle_${idx + 1}`}
                srOnlyLabel
                maxLength={50}
                required
                value={card.title}
                onChange={(val) => {
                  const next = [...bento.cards] as typeof bento.cards;
                  next[idx] = { ...card, title: val };
                  setBento({ ...bento, cards: next });
                }}
                inputClassName="w-full h-9 px-2.5 bg-white border border-[#E2E8E5] text-sm font-semibold"
              />
              <LabeledTextarea
                label={`Deskripsi Bento #${idx + 1}`}
                name={`bentoDesc_${idx + 1}`}
                srOnlyLabel
                rows={2}
                maxLength={180}
                required
                value={card.desc}
                onChange={(val) => {
                  const next = [...bento.cards] as typeof bento.cards;
                  next[idx] = { ...card, desc: val };
                  setBento({ ...bento, cards: next });
                }}
                textareaClassName="w-full p-2.5 bg-white border border-[#E2E8E5] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <LabeledInput
                  label={`Poin Kiri Bento #${idx + 1}`}
                  name={`bentoFooterLeft_${idx + 1}`}
                  srOnlyLabel
                  maxLength={28}
                  placeholder="Poin Kiri Bawah"
                  value={card.footerLeft}
                  onChange={(val) => {
                    const next = [...bento.cards] as typeof bento.cards;
                    next[idx] = { ...card, footerLeft: val };
                    setBento({ ...bento, cards: next });
                  }}
                  inputClassName="w-full h-8 px-2 bg-white border border-[#E2E8E5] text-[11px]"
                />
                <LabeledInput
                  label={`Poin Kanan Bento #${idx + 1}`}
                  name={`bentoFooterRight_${idx + 1}`}
                  srOnlyLabel
                  maxLength={28}
                  placeholder="Poin Kanan Bawah"
                  value={card.footerRight}
                  onChange={(val) => {
                    const next = [...bento.cards] as typeof bento.cards;
                    next[idx] = { ...card, footerRight: val };
                    setBento({ ...bento, cards: next });
                  }}
                  inputClassName="w-full h-8 px-2 bg-white border border-[#E2E8E5] text-[11px]"
                />
              </div>
              {idx === 2 && (
                <LabeledInput
                  label="Pesan WhatsApp Custom Paket"
                  name="bentoCustomWaMessage"
                  maxLength={160}
                  placeholder="Pesan WA saat klik konsultasi budget"
                  value={card.waMessage || ''}
                  onChange={(val) => {
                    const next = [...bento.cards] as typeof bento.cards;
                    next[idx] = { ...card, waMessage: val };
                    setBento({ ...bento, cards: next });
                  }}
                  inputClassName="w-full h-8 px-2 bg-white border border-[#E2E8E5] text-[11px]"
                />
              )}
            </div>
          ))}
        </div>
      </SectionFormCard>
    </div>
  );
};

export const HeroAndStrengthsEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent } = useStore();
  const { savingKey, savedMsg, errorMsg, saveSection } = useCmsSectionSaver();

  const contentVersionKey = useMemo(
    () =>
      JSON.stringify([
        siteContent.hero,
        siteContent.trustMetrics,
        siteContent.bentoAdvantages,
      ]),
    [siteContent.hero, siteContent.trustMetrics, siteContent.bentoAdvantages]
  );

  const handleSaveSection = <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string,
    isBlocked?: boolean
  ) => {
    void saveSection(e, {
      key,
      data,
      label,
      successMessage: `Bagian "${label}" berhasil diperbarui dan langsung aktif di Landing Page.`,
      isBlocked,
    });
  };

  return (
    <HeroAndStrengthsForm
      key={contentVersionKey}
      initialHero={siteContent.hero}
      initialMetrics={siteContent.trustMetrics}
      initialBento={siteContent.bentoAdvantages}
      savingKey={savingKey}
      savedMsg={savedMsg}
      errorMsg={errorMsg}
      onDirtyChange={onDirtyChange}
      onSaveSection={handleSaveSection}
    />
  );
};
