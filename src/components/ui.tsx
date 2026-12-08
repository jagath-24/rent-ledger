import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import type { BillStatus } from '../lib/api';
import { statusClass, statusLabel } from '../lib/format';

export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return <div className="inline-flex items-center gap-2.5">
    <span className={`flex h-10 w-10 items-center justify-center rounded-[14px] ${inverse ? 'bg-white/15 text-[#f0d09b]' : 'bg-ink text-[#edc98b]'}`}>
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true"><path d="M5 14.5 16 6l11 8.5v12H5v-12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M11 19h10M11 23h10M12.5 14.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M16 14.5v12" stroke="currentColor" strokeWidth="1.4" opacity=".65"/></svg>
    </span>
    <span><span className={`block font-display text-[18px] font-extrabold tracking-tight ${inverse ? 'text-white' : 'text-ink'}`}>RentLedger</span><span className={`-mt-0.5 block text-[9px] font-bold uppercase tracking-[.18em] ${inverse ? 'text-white/55' : 'text-slate-400'}`}>Chennai</span></span>
  </div>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
    <div>{eyebrow && <p className="mb-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#9a733b]">{eyebrow}</p>}<h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight text-ink sm:text-[2rem]">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}</div>
    {action && <div className="shrink-0">{action}</div>}
  </div>;
}

export function StatusPill({ status }: { status: BillStatus | 'NOT_BILLED' | 'VACANT' }) {
  const dot = status === 'PAID' ? 'bg-emerald-500' : status === 'PARTIAL' ? 'bg-amber-500' : status === 'PENDING' ? 'bg-rose-500' : status === 'NOT_BILLED' ? 'bg-blue-500' : status === 'VACANT' ? 'bg-slate-400' : 'bg-slate-500';
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${statusClass(status)}`}><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{statusLabel(status)}</span>;
}

export function Modal({ title, description, onClose, children, wide = false }: { title: string; description?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [onClose]);
  return <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
      <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7 sm:py-5"><div><h2 id="modal-title" className="font-display text-lg font-bold text-ink">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div><button onClick={onClose} className="btn-quiet -mr-2 -mt-1" aria-label="Close dialog"><X size={19} /></button></header>
      <div className="p-5 sm:p-7">{children}</div>
    </section>
  </div>;
}

export function Alert({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 font-bold">!</span><span className="flex-1">{children}</span>{onDismiss && <button onClick={onDismiss} aria-label="Dismiss" className="text-rose-500"><X size={16} /></button>}</div>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-800"><Check size={17} className="mt-0.5 shrink-0" />{children}</div>;
}

export function LoadingState({ label = 'Loading your ledger…' }: { label?: string }) {
  return <div className="flex min-h-52 items-center justify-center gap-3 text-sm font-medium text-slate-500"><span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-ink" />{label}</div>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1f2f3] text-ink"><span className="font-display text-xl font-bold">—</span></div><h3 className="font-display text-base font-bold text-ink">{title}</h3><p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{body}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="block"><span className="field-label">{label}</span><input className="field" {...props} /></label>;
}
