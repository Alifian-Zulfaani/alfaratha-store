import React, { useState, useEffect, useMemo, useId } from 'react';
import { Save, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { SiteContentBundle, SiteSectionKey } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ImagePickerField } from '../ui/ImagePickerField';
import { formatIDR } from '../../utils/whatsapp';

interface SiteSectionEditorProps {
  onDirtyChange?: (isDirty: boolean) => void;
}

interface SaveBannerProps {
  savedMsg: string;
  errorMsg: string;
}

const SaveBanner: React.FC<SaveBannerProps> = ({ savedMsg, errorMsg }) => (
  <>
    {savedMsg && (
      <div className="p-3 bg-[#E6EFEA] border border-[#3A6B5C]/30 text-[#2C5246] text-xs flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-[#3A6B5C] shrink-0" />
        <span>{savedMsg}</span>
      </div>
    )}
    {errorMsg && (
      <div
        role="alert"
        className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs flex items-center gap-2"
      >
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{errorMsg}</span>
      </div>
    )}
  </>
);

interface SectionFormCardProps {
  title: string;
  subtitle: string;
  saving: boolean;
  submitDisabled?: boolean;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}

const SectionFormCard: React.FC<SectionFormCardProps> = ({
  title,
  subtitle,
  saving,
  submitDisabled = false,
  onSubmit,
  children,
}) => (
  <form
    onSubmit={onSubmit}
    className="bg-white border border-[#E2E8E5] shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)] overflow-hidden"
  >
    <div className="px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 className="font-headline text-sm font-semibold text-[#18221E]">{title}</h2>
        <p className="text-[11px] text-[#52605A]">{subtitle}</p>
      </div>
      <button
        type="submit"
        disabled={saving || submitDisabled}
        className="h-9 px-4 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
      >
        <Save className="w-3.5 h-3.5" />
        <span>{saving ? 'Menyimpan...' : 'Simpan Bagian Ini'}</span>
      </button>
    </div>
    <div className="p-5 space-y-4">{children}</div>
  </form>
);

interface LabeledInputProps {
  label: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  type?: 'text' | 'email' | 'url';
  maxLength?: number;
  required?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  labelSize?: 'sm' | 'xs';
  srOnlyLabel?: boolean;
}

const LabeledInput: React.FC<LabeledInputProps> = ({
  label,
  name,
  value,
  onChange,
  type = 'text',
  maxLength,
  required = false,
  placeholder,
  className = '',
  inputClassName = 'w-full h-9 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs text-[#18221E] focus:outline-none focus:border-[#3A6B5C]',
  labelSize = 'xs',
  srOnlyLabel = false,
}) => {
  const autoId = useId();
  const fieldId = `cms-${name}-${autoId}`;
  const labelClass = srOnlyLabel
    ? 'sr-only'
    : labelSize === 'sm'
    ? 'block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1'
    : 'block text-[10.5px] font-semibold uppercase text-[#52605A] mb-1';

  return (
    <div className={className}>
      <label htmlFor={fieldId} className={labelClass}>
        {label}
      </label>
      <input
        id={fieldId}
        name={name}
        type={type}
        maxLength={maxLength}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClassName}
      />
    </div>
  );
};

interface LabeledTextareaProps {
  label: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  maxLength?: number;
  required?: boolean;
  placeholder?: string;
  className?: string;
  textareaClassName?: string;
  labelSize?: 'sm' | 'xs';
  srOnlyLabel?: boolean;
}

const LabeledTextarea: React.FC<LabeledTextareaProps> = ({
  label,
  name,
  value,
  onChange,
  rows = 2,
  maxLength,
  required = false,
  placeholder,
  className = '',
  textareaClassName = 'w-full p-2.5 bg-[#F8FAF9] border border-[#E2E8E5] text-xs text-[#18221E] focus:outline-none focus:border-[#3A6B5C]',
  labelSize = 'xs',
  srOnlyLabel = false,
}) => {
  const autoId = useId();
  const fieldId = `cms-${name}-${autoId}`;
  const labelClass = srOnlyLabel
    ? 'sr-only'
    : labelSize === 'sm'
    ? 'block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1'
    : 'block text-[10.5px] font-semibold uppercase text-[#52605A] mb-1';

  return (
    <div className={className}>
      <label htmlFor={fieldId} className={labelClass}>
        {label}
      </label>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        maxLength={maxLength}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={textareaClassName}
      />
    </div>
  );
};

export const HeroAndStrengthsEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent, saveSiteSection, products } = useStore();
  const { toast } = useToast();
  const [hero, setHero] = useState(siteContent.hero);
  const [metrics, setMetrics] = useState(siteContent.trustMetrics);
  const [bento, setBento] = useState(siteContent.bentoAdvantages);
  const [syncProductId, setSyncProductId] = useState('');
  const [savingKey, setSavingKey] = useState<SiteSectionKey | null>(null);
  const [isHeroImageUploading, setIsHeroImageUploading] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const syncSelectId = useId();

  useEffect(() => {
    setHero(siteContent.hero);
    setMetrics(siteContent.trustMetrics);
    setBento(siteContent.bentoAdvantages);
  }, [siteContent]);

  useEffect(() => {
    if (!syncProductId && products.length > 0) {
      const matched = products.find((p) =>
        p.name.toLowerCase().includes(siteContent.hero.showcaseTitle.trim().toLowerCase())
      );
      setSyncProductId((matched || products[0]).id);
    }
  }, [products, syncProductId, siteContent.hero.showcaseTitle]);

  const isDirty = useMemo(
    () =>
      JSON.stringify(hero) !== JSON.stringify(siteContent.hero) ||
      JSON.stringify(metrics) !== JSON.stringify(siteContent.trustMetrics) ||
      JSON.stringify(bento) !== JSON.stringify(siteContent.bentoAdvantages),
    [hero, metrics, bento, siteContent.hero, siteContent.trustMetrics, siteContent.bentoAdvantages]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const handleSyncShowcaseFromProduct = () => {
    const prod = products.find((p) => p.id === syncProductId);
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

  const handleSave = async <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => {
    e.preventDefault();
    if (savingKey || isHeroImageUploading) return;
    setErrorMsg('');
    setSavedMsg('');
    setSavingKey(key);
    try {
      const res = await saveSiteSection(key, data);
      if (!res.ok) {
        const msg = res.error || 'Gagal menyimpan perubahan.';
        setErrorMsg(msg);
        toast.error(msg, { title: `Gagal Simpan ${label}` });
        return;
      }
      const successText = `Bagian "${label}" berhasil diperbarui dan langsung aktif di Landing Page.`;
      setSavedMsg(successText);
      toast.success(successText, { title: 'Konten Etalase Disimpan' });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <SaveBanner savedMsg={savedMsg} errorMsg={errorMsg} />

      {/* 1. Hero & Featured Card */}
      <SectionFormCard
        title="Bagian Hero & Kartu Sorotan Utama"
        subtitle="Teks pembuka di atas halaman depan beserta kartu produk sorotan di sisi kanan."
        saving={savingKey === 'hero'}
        submitDisabled={isHeroImageUploading}
        onSubmit={(e) => void handleSave(e, 'hero', hero, 'Hero & Kartu Sorotan')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LabeledInput
            className="sm:col-span-2"
            label="Badge Atas Hero (Max 75 kar)"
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
                    value={syncProductId}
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

export const StepsAndCtaEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent, saveSiteSection } = useStore();
  const { toast } = useToast();
  const [stepsData, setStepsData] = useState(siteContent.orderSteps);
  const [finalCta, setFinalCta] = useState(siteContent.finalCta);
  const [headers, setHeaders] = useState(siteContent.catalogHeaders);
  const [savingKey, setSavingKey] = useState<SiteSectionKey | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setStepsData(siteContent.orderSteps);
    setFinalCta(siteContent.finalCta);
    setHeaders(siteContent.catalogHeaders);
  }, [siteContent]);

  const isDirty = useMemo(
    () =>
      JSON.stringify(stepsData) !== JSON.stringify(siteContent.orderSteps) ||
      JSON.stringify(finalCta) !== JSON.stringify(siteContent.finalCta) ||
      JSON.stringify(headers) !== JSON.stringify(siteContent.catalogHeaders),
    [
      stepsData,
      finalCta,
      headers,
      siteContent.orderSteps,
      siteContent.finalCta,
      siteContent.catalogHeaders,
    ]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const handleSave = async <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => {
    e.preventDefault();
    if (savingKey) return;
    setErrorMsg('');
    setSavedMsg('');
    setSavingKey(key);
    try {
      const res = await saveSiteSection(key, data);
      if (!res.ok) {
        const msg = res.error || 'Gagal menyimpan perubahan.';
        setErrorMsg(msg);
        toast.error(msg, { title: `Gagal Simpan ${label}` });
        return;
      }
      const successText = `Bagian "${label}" berhasil disimpan ke Supabase.`;
      setSavedMsg(successText);
      toast.success(successText, { title: 'Konten Etalase Disimpan' });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <SaveBanner savedMsg={savedMsg} errorMsg={errorMsg} />

      {/* Order Steps */}
      <SectionFormCard
        title="Alur Cara Pemesanan (3 Langkah Tetap)"
        subtitle="Mengatur judul section beserta 3 langkah urutan pemesanan di etalase."
        saving={savingKey === 'orderSteps'}
        onSubmit={(e) => void handleSave(e, 'orderSteps', stepsData, 'Cara Pemesanan')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-2 border-b border-[#E2E8E5]">
          <LabeledInput
            label="Eyebrow Cara Pemesanan"
            name="stepsEyebrow"
            placeholder="Eyebrow"
            maxLength={35}
            value={stepsData.eyebrow}
            onChange={(val) => setStepsData({ ...stepsData, eyebrow: val })}
          />
          <LabeledInput
            label="Judul Section Pemesanan"
            name="stepsHeading"
            placeholder="Judul Section"
            maxLength={50}
            value={stepsData.heading}
            onChange={(val) => setStepsData({ ...stepsData, heading: val })}
          />
          <LabeledInput
            label="Badge Jam Layanan"
            name="stepsHoursBadge"
            placeholder="Jam Layanan Admin"
            maxLength={45}
            value={stepsData.hoursBadge}
            onChange={(val) => setStepsData({ ...stepsData, hoursBadge: val })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stepsData.steps.map((st, idx) => (
            <div key={st.step} className="p-3.5 bg-[#F8FAF9] border border-[#E2E8E5] space-y-2.5">
              <span className="text-[10.5px] font-bold uppercase text-[#3A6B5C]">
                LANGKAH {st.step}
              </span>
              <LabeledInput
                label={`Judul Langkah ${st.step}`}
                name={`stepTitle_${st.step}`}
                srOnlyLabel
                maxLength={45}
                required
                value={st.title}
                onChange={(val) => {
                  const next = [...stepsData.steps] as typeof stepsData.steps;
                  next[idx] = { ...st, title: val };
                  setStepsData({ ...stepsData, steps: next });
                }}
                inputClassName="w-full h-9 px-2.5 bg-white border border-[#E2E8E5] text-xs font-semibold"
              />
              <LabeledTextarea
                label={`Deskripsi Langkah ${st.step}`}
                name={`stepDesc_${st.step}`}
                srOnlyLabel
                rows={3}
                maxLength={160}
                required
                value={st.desc}
                onChange={(val) => {
                  const next = [...stepsData.steps] as typeof stepsData.steps;
                  next[idx] = { ...st, desc: val };
                  setStepsData({ ...stepsData, steps: next });
                }}
                textareaClassName="w-full p-2.5 bg-white border border-[#E2E8E5] text-xs"
              />
            </div>
          ))}
        </div>
      </SectionFormCard>

      {/* Final CTA & Map Card */}
      <SectionFormCard
        title="Banner Penutup (Final CTA) & Kartu Google Maps"
        subtitle="Mengatur ajakan penutup beserta teks kartu peta toko."
        saving={savingKey === 'finalCta'}
        onSubmit={(e) => void handleSave(e, 'finalCta', finalCta, 'Banner Penutup & Peta')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LabeledInput
            label="Badge Atas"
            name="finalCtaBadge"
            maxLength={40}
            value={finalCta.badge}
            onChange={(val) => setFinalCta({ ...finalCta, badge: val })}
          />
          <LabeledInput
            label="Judul Besar Penutup"
            name="finalCtaHeading"
            maxLength={85}
            value={finalCta.heading}
            onChange={(val) => setFinalCta({ ...finalCta, heading: val })}
          />
          <LabeledTextarea
            className="sm:col-span-2"
            label="Deskripsi CTA"
            name="finalCtaDescription"
            rows={2}
            maxLength={220}
            value={finalCta.description}
            onChange={(val) => setFinalCta({ ...finalCta, description: val })}
            textareaClassName="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs"
          />
          <LabeledInput
            label="Tombol Utama WhatsApp"
            name="finalCtaPrimaryBtn"
            maxLength={35}
            value={finalCta.primaryBtnLabel}
            onChange={(val) => setFinalCta({ ...finalCta, primaryBtnLabel: val })}
          />
          <LabeledInput
            label="Tombol Sekunder Google Maps"
            name="finalCtaSecondaryBtn"
            maxLength={35}
            value={finalCta.secondaryBtnLabel}
            onChange={(val) => setFinalCta({ ...finalCta, secondaryBtnLabel: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Pesan WhatsApp Tombol Utama CTA"
            name="finalCtaPrimaryWaMessage"
            maxLength={180}
            value={finalCta.primaryWaMessage}
            onChange={(val) => setFinalCta({ ...finalCta, primaryWaMessage: val })}
          />
          <LabeledInput
            label="Judul Header Kartu Peta"
            name="finalCtaMapTitle"
            maxLength={40}
            value={finalCta.mapTitle}
            onChange={(val) => setFinalCta({ ...finalCta, mapTitle: val })}
          />
          <LabeledInput
            label="Badge Kanan Kartu Peta"
            name="finalCtaMapBadge"
            maxLength={30}
            value={finalCta.mapBadge}
            onChange={(val) => setFinalCta({ ...finalCta, mapBadge: val })}
          />
          <LabeledInput
            label="Judul Kartu Peta (Sebelum Muat)"
            name="finalCtaMapCardTitle"
            maxLength={40}
            value={finalCta.mapCardTitle}
            onChange={(val) => setFinalCta({ ...finalCta, mapCardTitle: val })}
          />
          <LabeledInput
            label="Tombol Muat Peta"
            name="finalCtaMapActionLabel"
            maxLength={35}
            value={finalCta.mapActionLabel}
            onChange={(val) => setFinalCta({ ...finalCta, mapActionLabel: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Deskripsi Kartu Peta Toko"
            name="finalCtaMapCardDesc"
            maxLength={140}
            value={finalCta.mapCardDesc}
            onChange={(val) => setFinalCta({ ...finalCta, mapCardDesc: val })}
          />
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([0, 1, 2] as const).map((idx) => (
              <LabeledInput
                key={idx}
                label={`Poin Jaminan #${idx + 1}`}
                name={`finalCtaGuarantee_${idx + 1}`}
                maxLength={35}
                value={finalCta.guarantees[idx] || ''}
                onChange={(val) => {
                  const next: [string, string, string] = [
                    finalCta.guarantees[0] || '',
                    finalCta.guarantees[1] || '',
                    finalCta.guarantees[2] || '',
                  ];
                  next[idx] = val;
                  setFinalCta({ ...finalCta, guarantees: next });
                }}
              />
            ))}
          </div>
        </div>
      </SectionFormCard>

      {/* Catalog / Bundle / Testimonial / FAQ Headers */}
      <SectionFormCard
        title="Judul, Pengantar & Pesan WA Section Katalog, Paket, Testimoni, FAQ"
        subtitle="Mengatur heading, subjudul, dan template pesan WhatsApp di seluruh blok section etalase."
        saving={savingKey === 'catalogHeaders'}
        onSubmit={(e) => void handleSave(e, 'catalogHeaders', headers, 'Judul Section Etalase')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <LabeledInput
            label="Eyebrow Katalog Produk"
            name="headersProductEyebrow"
            maxLength={40}
            value={headers.productEyebrow}
            onChange={(val) => setHeaders({ ...headers, productEyebrow: val })}
          />
          <LabeledInput
            label="Judul Katalog Produk"
            name="headersProductHeading"
            maxLength={50}
            value={headers.productHeading}
            onChange={(val) => setHeaders({ ...headers, productHeading: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Subjudul Katalog Produk"
            name="headersProductSubtitle"
            maxLength={140}
            value={headers.productSubtitle}
            onChange={(val) => setHeaders({ ...headers, productSubtitle: val })}
          />
          <LabeledInput
            label="Judul Grosir Kartonan (Strip Bawah Katalog)"
            name="headersWholesaleTitle"
            maxLength={70}
            value={headers.wholesaleTitle}
            onChange={(val) => setHeaders({ ...headers, wholesaleTitle: val })}
          />
          <LabeledInput
            label="Label Tombol Grosir"
            name="headersWholesaleBtnLabel"
            maxLength={32}
            value={headers.wholesaleBtnLabel}
            onChange={(val) => setHeaders({ ...headers, wholesaleBtnLabel: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Subjudul Grosir / Partai Besar"
            name="headersWholesaleSubtitle"
            maxLength={140}
            value={headers.wholesaleSubtitle}
            onChange={(val) => setHeaders({ ...headers, wholesaleSubtitle: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Pesan WhatsApp Otomatis Grosir"
            name="headersWholesaleWaMessage"
            maxLength={180}
            value={headers.wholesaleWaMessage}
            onChange={(val) => setHeaders({ ...headers, wholesaleWaMessage: val })}
          />

          <LabeledInput
            label="Eyebrow Paket Oleh-Oleh"
            name="headersBundleEyebrow"
            maxLength={40}
            value={headers.bundleEyebrow}
            onChange={(val) => setHeaders({ ...headers, bundleEyebrow: val })}
          />
          <LabeledInput
            label="Judul Section Paket Oleh-Oleh"
            name="headersBundleHeading"
            maxLength={50}
            value={headers.bundleHeading}
            onChange={(val) => setHeaders({ ...headers, bundleHeading: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Subjudul Section Paket"
            name="headersBundleSubtitle"
            maxLength={180}
            value={headers.bundleSubtitle}
            onChange={(val) => setHeaders({ ...headers, bundleSubtitle: val })}
          />
          <LabeledInput
            label="Catatan Jadwal Kirim Paket"
            name="headersBundleScheduleNote"
            maxLength={120}
            value={headers.bundleScheduleNote}
            onChange={(val) => setHeaders({ ...headers, bundleScheduleNote: val })}
          />
          <LabeledInput
            label="Label Tautan Jadwal Kirim"
            name="headersBundleScheduleLabel"
            maxLength={32}
            value={headers.bundleScheduleLabel}
            onChange={(val) => setHeaders({ ...headers, bundleScheduleLabel: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Pesan WhatsApp Jadwal Kirim Paket"
            name="headersBundleScheduleMessage"
            maxLength={180}
            value={headers.bundleScheduleMessage}
            onChange={(val) => setHeaders({ ...headers, bundleScheduleMessage: val })}
          />

          <LabeledInput
            label="Eyebrow Section Testimoni"
            name="headersTestimonialEyebrow"
            maxLength={40}
            value={headers.testimonialEyebrow}
            onChange={(val) => setHeaders({ ...headers, testimonialEyebrow: val })}
          />
          <LabeledInput
            label="Judul Section Testimoni"
            name="headersTestimonialHeading"
            maxLength={40}
            value={headers.testimonialHeading}
            onChange={(val) => setHeaders({ ...headers, testimonialHeading: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Subjudul Section Testimoni"
            name="headersTestimonialSubtitle"
            maxLength={120}
            value={headers.testimonialSubtitle}
            onChange={(val) => setHeaders({ ...headers, testimonialSubtitle: val })}
          />

          <LabeledInput
            label="Eyebrow Section FAQ"
            name="headersFaqEyebrow"
            maxLength={40}
            value={headers.faqEyebrow}
            onChange={(val) => setHeaders({ ...headers, faqEyebrow: val })}
          />
          <LabeledInput
            label="Judul Section FAQ"
            name="headersFaqHeading"
            maxLength={45}
            value={headers.faqHeading}
            onChange={(val) => setHeaders({ ...headers, faqHeading: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Subjudul Section FAQ"
            name="headersFaqSubtitle"
            maxLength={120}
            value={headers.faqSubtitle}
            onChange={(val) => setHeaders({ ...headers, faqSubtitle: val })}
          />
          <LabeledInput
            label="Teks Ajakan Bawah FAQ"
            name="headersFaqCtaPrompt"
            maxLength={100}
            value={headers.faqCtaPrompt}
            onChange={(val) => setHeaders({ ...headers, faqCtaPrompt: val })}
          />
          <LabeledInput
            label="Tombol Tanya Admin FAQ"
            name="headersFaqCtaLabel"
            maxLength={32}
            value={headers.faqCtaLabel}
            onChange={(val) => setHeaders({ ...headers, faqCtaLabel: val })}
          />
          <LabeledInput
            className="sm:col-span-2"
            label="Pesan WhatsApp Otomatis Bawah FAQ"
            name="headersFaqWaMessage"
            maxLength={180}
            value={headers.faqWaMessage}
            onChange={(val) => setHeaders({ ...headers, faqWaMessage: val })}
          />
        </div>
      </SectionFormCard>
    </div>
  );
};

export const GeneralContactEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent, saveSiteSection } = useStore();
  const { toast } = useToast();
  const [general, setGeneral] = useState(siteContent.general);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setGeneral(siteContent.general);
  }, [siteContent.general]);

  const isDirty = useMemo(
    () => JSON.stringify(general) !== JSON.stringify(siteContent.general),
    [general, siteContent.general]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setErrorMsg('');
    setSavedMsg('');
    setSaving(true);
    try {
      const res = await saveSiteSection('general', general);
      if (!res.ok) {
        const msg = res.error || 'Gagal menyimpan profil toko.';
        setErrorMsg(msg);
        toast.error(msg, { title: 'Gagal Simpan Toko & Kontak' });
        return;
      }
      const successText = 'Profil toko, nomor WhatsApp, jam buka & tautan peta berhasil diperbarui.';
      setSavedMsg(successText);
      toast.success(successText, { title: 'Toko & Kontak Disimpan' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <SaveBanner savedMsg={savedMsg} errorMsg={errorMsg} />

      <SectionFormCard
        title="Identitas Toko, Nomor WhatsApp, Jam Buka & Google Maps"
        subtitle="Dipakai di Navbar, tombol Pesan via WA, Struk Digital POS, Footer, dan Peta Toko."
        saving={saving}
        onSubmit={(e) => void handleSubmit(e)}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LabeledInput
            label="Nama Toko / Brand"
            name="generalStoreName"
            labelSize="sm"
            required
            maxLength={40}
            value={general.storeName}
            onChange={(val) => setGeneral({ ...general, storeName: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            label="Email Toko"
            name="generalEmail"
            type="email"
            labelSize="sm"
            required
            maxLength={60}
            value={general.email}
            onChange={(val) => setGeneral({ ...general, email: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            label="Nomor WhatsApp Sistem (Awali 62, Tanpa +)"
            name="generalWhatsappNumber"
            labelSize="sm"
            required
            maxLength={20}
            placeholder="6281554431137"
            value={general.whatsappNumber}
            onChange={(val) =>
              setGeneral({
                ...general,
                whatsappNumber: val.replace(/\D/g, ''),
              })
            }
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono"
          />

          <LabeledInput
            label="Format Tampilan Nomor WhatsApp"
            name="generalWhatsappDisplay"
            labelSize="sm"
            required
            maxLength={25}
            placeholder="+62 815-5443-1137"
            value={general.whatsappDisplay}
            onChange={(val) => setGeneral({ ...general, whatsappDisplay: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono"
          />

          <LabeledInput
            label="Jam Operasional Lengkap"
            name="generalOperatingHours"
            labelSize="sm"
            required
            maxLength={60}
            value={general.operatingHours}
            onChange={(val) => setGeneral({ ...general, operatingHours: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            label="Jam Operasional Singkat"
            name="generalOperatingHoursShort"
            labelSize="sm"
            maxLength={30}
            placeholder="07.30 - 22.00 WIB"
            value={general.operatingHoursShort}
            onChange={(val) => setGeneral({ ...general, operatingHoursShort: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            className="sm:col-span-2"
            label="Teks Tooltip WhatsApp Melayang"
            name="generalFloatingTooltip"
            labelSize="sm"
            maxLength={40}
            value={general.floatingTooltip}
            onChange={(val) => setGeneral({ ...general, floatingTooltip: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledTextarea
            className="sm:col-span-2"
            label="Tagline Singkat Footer"
            name="generalTagline"
            labelSize="sm"
            rows={2}
            maxLength={160}
            value={general.tagline}
            onChange={(val) => setGeneral({ ...general, tagline: val })}
            textareaClassName="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            className="sm:col-span-2"
            label="Tautan Google Maps Toko"
            name="generalGoogleMapsUrl"
            type="url"
            labelSize="sm"
            required
            value={general.googleMapsUrl}
            onChange={(val) => setGeneral({ ...general, googleMapsUrl: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs font-mono"
          />

          <LabeledInput
            className="sm:col-span-2"
            label="URL Embed Iframe Google Maps"
            name="generalGoogleMapsEmbedUrl"
            type="url"
            labelSize="sm"
            value={general.googleMapsEmbedUrl}
            onChange={(val) => setGeneral({ ...general, googleMapsEmbedUrl: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs font-mono"
          />

          <LabeledInput
            label="Badge Kepercayaan Footer"
            name="generalFooterBadge"
            labelSize="sm"
            maxLength={50}
            value={general.footerBadge}
            onChange={(val) => setGeneral({ ...general, footerBadge: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            label="Teks Hak Cipta Footer"
            name="generalCopyrightText"
            labelSize="sm"
            maxLength={80}
            value={general.copyrightText}
            onChange={(val) => setGeneral({ ...general, copyrightText: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />

          <LabeledInput
            className="sm:col-span-2"
            label="Catatan Penyimpanan Footer"
            name="generalFooterStorageNote"
            labelSize="sm"
            maxLength={140}
            value={general.footerStorageNote}
            onChange={(val) => setGeneral({ ...general, footerStorageNote: val })}
            inputClassName="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm"
          />
        </div>
      </SectionFormCard>
    </div>
  );
};
