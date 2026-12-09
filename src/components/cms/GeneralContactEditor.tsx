import React, { useState, useMemo } from 'react';
import { SiteGeneralContent } from '../../types';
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

interface GeneralContactFormProps {
  initialGeneral: SiteGeneralContent;
  saving: boolean;
  savedMsg: string;
  errorMsg: string;
  onDirtyChange?: (isDirty: boolean) => void;
  onSave: (e: React.FormEvent, data: SiteGeneralContent) => void;
}

const GeneralContactForm: React.FC<GeneralContactFormProps> = ({
  initialGeneral,
  saving,
  savedMsg,
  errorMsg,
  onDirtyChange,
  onSave,
}) => {
  const [general, setGeneral] = useState(initialGeneral);

  const isDirty = useMemo(
    () => JSON.stringify(general) !== JSON.stringify(initialGeneral),
    [general, initialGeneral]
  );

  useReportDirtyState(isDirty, onDirtyChange);

  return (
    <div className="space-y-5">
      <SaveBanner savedMsg={savedMsg} errorMsg={errorMsg} />

      <SectionFormCard
        title="Identitas Toko, Nomor WhatsApp, Jam Buka & Google Maps"
        subtitle="Dipakai di Navbar, tombol Pesan via WA, Struk Digital POS, Footer, dan Peta Toko."
        saving={saving}
        onSubmit={(e) => onSave(e, general)}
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

export const GeneralContactEditor: React.FC<SiteSectionEditorProps> = ({
  onDirtyChange,
}) => {
  const { siteContent } = useStore();
  const { savingKey, savedMsg, errorMsg, saveSection } = useCmsSectionSaver();

  const contentVersionKey = useMemo(
    () => JSON.stringify(siteContent.general),
    [siteContent.general]
  );

  const handleSave = (e: React.FormEvent, data: SiteGeneralContent) =>
    void saveSection(e, {
      key: 'general',
      data,
      label: 'Toko & Kontak',
      successMessage:
        'Profil toko, nomor WhatsApp, jam buka & tautan peta berhasil diperbarui.',
      toastTitle: 'Toko & Kontak Disimpan',
    });

  return (
    <GeneralContactForm
      key={contentVersionKey}
      initialGeneral={siteContent.general}
      saving={savingKey === 'general'}
      savedMsg={savedMsg}
      errorMsg={errorMsg}
      onDirtyChange={onDirtyChange}
      onSave={handleSave}
    />
  );
};
