import React, { useId } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';

export interface SiteSectionEditorProps {
  onDirtyChange?: (isDirty: boolean) => void;
}

interface SaveBannerProps {
  savedMsg: string;
  errorMsg: string;
}

export const SaveBanner: React.FC<SaveBannerProps> = ({ savedMsg, errorMsg }) => (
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

export const SectionFormCard: React.FC<SectionFormCardProps> = ({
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

export const LabeledInput: React.FC<LabeledInputProps> = ({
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

export const LabeledTextarea: React.FC<LabeledTextareaProps> = ({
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
