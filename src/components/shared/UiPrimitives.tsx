import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackText,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-purple-100 via-pink-50 to-purple-50 dark:from-slate-800 dark:via-slate-800 dark:to-purple-950 text-purple-700 dark:text-purple-200 font-semibold text-sm select-none ${className}`}
        aria-label={alt}
      >
        <span className="truncate px-2">{fallbackText || alt.slice(0, 2).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-2.5 cursor-pointer select-none">
      <div className="min-w-0">
        <div className="text-sm font-medium text-zinc-900 dark:text-slate-100">{label}</div>
        {description && (
          <div className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
          checked ? 'bg-[#7C3AED]' : 'bg-zinc-300 dark:bg-slate-600'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-slate-100">{title}</h3>
          {subtitle && (
            <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function StatusText({
  tone = 'neutral',
  children,
}: {
  tone?: 'green' | 'orange' | 'red' | 'purple' | 'neutral';
  children: React.ReactNode;
}) {
  const map = {
    green: 'text-emerald-700 dark:text-emerald-400',
    orange: 'text-amber-700 dark:text-amber-400',
    red: 'text-rose-700 dark:text-rose-400',
    purple: 'text-purple-700 dark:text-purple-400',
    neutral: 'text-zinc-600 dark:text-slate-400',
  };
  return <span className={`text-xs font-semibold whitespace-nowrap ${map[tone]}`}>{children}</span>;
}

export function InputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  help,
  disabled,
}: {
  label: string;
  value: string | number;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  help?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 disabled:opacity-60"
      />
      {help && <p className="text-[11px] text-zinc-500 dark:text-slate-400">{help}</p>}
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300">{label}</label>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
      />
    </div>
  );
}

export function PaginationBar({
  page,
  total,
  pageSize = 20,
  onChange,
}: {
  page: number;
  total: number;
  pageSize?: number;
  onChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between pt-3 text-xs text-zinc-600 dark:text-slate-400">
      <span className="tabular-nums">
        Page {page} of {totalPages} · {total} record(s)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 disabled:opacity-40 hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ModalShell({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-2xl shadow-xl`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export function ToastHost({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm bg-white dark:bg-slate-900 ${
            t.tone === 'success'
              ? 'border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : t.tone === 'error'
                ? 'border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : 'border-zinc-200 dark:border-slate-700 text-zinc-800 dark:text-slate-100'
          }`}
        >
          {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
          {t.tone === 'error' && <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
          {t.tone === 'info' && <Info className="w-4 h-4 mt-0.5 shrink-0" />}
          <span className="flex-1">{t.text}</span>
          <button type="button" onClick={() => onDismiss(t.id)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
