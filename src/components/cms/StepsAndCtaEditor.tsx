import React, { useState, useMemo } from 'react';
import { SiteContentBundle, SiteSectionKey } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useCmsSectionSaver } from '../../hooks/useCmsSectionSaver';
import { useReportDirtyState } from '../../hooks/useUnsavedChanges';
import {
  LabeledInput,
  LabeledTextarea,
  SaveBanner,
  SectionFormCard,
  SiteSectionEditorProps,
} from './CmsFormPrimitives';

interface StepsAndCtaFormProps {
  initialOrderSteps: SiteContentBundle['orderSteps'];
  initialFinalCta: SiteContentBundle['finalCta'];
  initialCatalogHeaders: SiteContentBundle['catalogHeaders'];
  savingKey: SiteSectionKey | null;
  savedMsg: string;
  errorMsg: string;
  onDirtyChange?: (isDirty: boolean) => void;
  onSaveSection: <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => void;
}

const StepsAndCtaForm: React.FC<StepsAndCtaFormProps> = ({
  initialOrderSteps,
  initialFinalCta,
  initialCatalogHeaders,
  savingKey,
  savedMsg,
  errorMsg,
  onDirtyChange,
  onSaveSection,
}) => {
  const [stepsData, setStepsData] = useState(initialOrderSteps);
  const [finalCta, setFinalCta] = useState(initialFinalCta);
  const [headers, setHeaders] = useState(initialCatalogHeaders);

  const isDirty = useMemo(
    () =>
      JSON.stringify(stepsData) !== JSON.stringify(initialOrderSteps) ||
      JSON.stringify(finalCta) !== JSON.stringify(initialFinalCta) ||
      JSON.stringify(headers) !== JSON.stringify(initialCatalogHeaders),
    [
      stepsData,
      finalCta,
      headers,
      initialOrderSteps,
      initialFinalCta,
      initialCatalogHeaders,
    ]
  );

  useReportDirtyState(isDirty, onDirtyChange);

  const handleSave = <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => onSaveSection(e, key, data, label);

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

export const StepsAndCtaEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent } = useStore();
  const { savingKey, savedMsg, errorMsg, saveSection } = useCmsSectionSaver();

  const contentVersionKey = useMemo(
    () =>
      JSON.stringify([
        siteContent.orderSteps,
        siteContent.finalCta,
        siteContent.catalogHeaders,
      ]),
    [siteContent.orderSteps, siteContent.finalCta, siteContent.catalogHeaders]
  );

  const handleSaveSection = <K extends SiteSectionKey>(
    e: React.FormEvent,
    key: K,
    data: SiteContentBundle[K],
    label: string
  ) => {
    void saveSection(e, {
      key,
      data,
      label,
      successMessage: `Bagian "${label}" berhasil disimpan ke Supabase.`,
    });
  };

  return (
    <StepsAndCtaForm
      key={contentVersionKey}
      initialOrderSteps={siteContent.orderSteps}
      initialFinalCta={siteContent.finalCta}
      initialCatalogHeaders={siteContent.catalogHeaders}
      savingKey={savingKey}
      savedMsg={savedMsg}
      errorMsg={errorMsg}
      onDirtyChange={onDirtyChange}
      onSaveSection={handleSaveSection}
    />
  );
};
