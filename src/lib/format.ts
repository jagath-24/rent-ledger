import type { BillStatus } from './api';

export const inr = (value: number | string | null | undefined): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value ?? 0));

export const monthLabel = (month: string): string => {
  if (!month) return '';
  const [year, number] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(year, number - 1, 1));
};

export const shortDate = (date?: string | null): string => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date.slice(0, 10)}T00:00:00`));
};

export const statusLabel = (status: BillStatus | 'NOT_BILLED' | 'VACANT'): string => ({
  PAID: 'Paid', PARTIAL: 'Partial', PENDING: 'Pending', ROLLED_FORWARD: 'Carried forward', NOT_BILLED: 'Not billed', VACANT: 'Vacant',
}[status]);

export const statusClass = (status: BillStatus | 'NOT_BILLED' | 'VACANT'): string => ({
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  PARTIAL: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  PENDING: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  ROLLED_FORWARD: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  NOT_BILLED: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  VACANT: 'bg-slate-100 text-slate-500 ring-slate-500/15',
}[status]);

export const todayIso = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
