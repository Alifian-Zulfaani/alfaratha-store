import React, { useState } from 'react';
import { SiteContentBundle, SiteSectionKey } from '../types';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';

interface SaveSiteSectionParams<K extends SiteSectionKey> {
  key: K;
  data: SiteContentBundle[K];
  label: string;
  successMessage: string;
  toastTitle?: string;
  isBlocked?: boolean;
}

/**
 * Shared save workflow for CMS section forms inside `SiteSectionsEditor`.
 */
export function useCmsSectionSaver() {
  const { saveSiteSection } = useStore();
  const { toast } = useToast();
  const [savingKey, setSavingKey] = useState<SiteSectionKey | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const saveSection = async <K extends SiteSectionKey>(
    e: React.FormEvent,
    params: SaveSiteSectionParams<K>
  ) => {
    e.preventDefault();
    if (savingKey || params.isBlocked) return;

    setErrorMsg('');
    setSavedMsg('');
    setSavingKey(params.key);
    try {
      const res = await saveSiteSection(params.key, params.data);
      if (!res.ok) {
        const msg = res.error || 'Gagal menyimpan perubahan.';
        setErrorMsg(msg);
        toast.error(msg, { title: `Gagal Simpan ${params.label}` });
        return;
      }
      setSavedMsg(params.successMessage);
      toast.success(params.successMessage, {
        title: params.toastTitle || 'Konten Etalase Disimpan',
      });
    } finally {
      setSavingKey(null);
    }
  };

  return {
    savingKey,
    savedMsg,
    errorMsg,
    saveSection,
  };
}
