import { useEffect } from 'react';
import { BadgeCheck, Loader2, X } from 'lucide-react';

export const cx = (...c) => c.filter(Boolean).join(' ');

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={cx('animate-spin text-brand-600', className)} aria-hidden="true" />;
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm text-ink/60" role="status">
      <Spinner className="h-7 w-7" />
      {label}
    </div>
  );
}

const STATUS_STYLE = {
  Requested: 'bg-saffron-100 text-amber-800 ring-amber-200',
  Accepted: 'bg-sky-50 text-sky-800 ring-sky-200',
  'On the way': 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  'In Progress': 'bg-violet-50 text-violet-800 ring-violet-200',
  Completed: 'bg-brand-50 text-brand-800 ring-brand-200',
  Cancelled: 'bg-red-50 text-red-800 ring-red-200',
  pending: 'bg-saffron-100 text-amber-800 ring-amber-200',
  verified: 'bg-brand-50 text-brand-800 ring-brand-200',
  rejected: 'bg-red-50 text-red-800 ring-red-200',
  Paid: 'bg-brand-50 text-brand-800 ring-brand-200',
  Unpaid: 'bg-slate-100 text-slate-700 ring-slate-200',
  Refunded: 'bg-sky-50 text-sky-800 ring-sky-200',
};
export function StatusBadge({ status, className }) {
  return (
    <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', STATUS_STYLE[status] || 'bg-slate-100 text-slate-700 ring-slate-200', className)}>
      {status}
    </span>
  );
}

export function VerifiedBadge({ className }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200', className)} title="Documents checked by Sahulat">
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified
    </span>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink/60">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'brand' }) {
  const tones = { brand: 'bg-brand-50 text-brand-700', saffron: 'bg-saffron-100 text-saffron-600', slate: 'bg-slate-100 text-slate-700' };
  return (
    <div className="card flex items-center gap-4 p-5">
      {Icon && <div className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', tones[tone])}><Icon className="h-5 w-5" /></div>}
      <div className="min-w-0">
        <p className="text-sm text-ink/60">{label}</p>
        <p className="truncate font-display text-2xl font-bold">{value}</p>
        {hint && <p className="text-xs text-ink/50">{hint}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      {Icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="h-6 w-6" /></div>}
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-ink/60">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      {label && <label htmlFor={htmlFor} className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-card sm:max-w-md sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-ink/50 hover:bg-brand-50 hover:text-ink"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LiveDot({ label = 'Live' }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
      </span>
      {label}
    </span>
  );
}
