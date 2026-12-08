import { useState, type FormEvent } from 'react';
import type { Bill, PaymentMode } from '../lib/api';
import { moneyValue, recordPayment } from '../lib/api';
import { inr, todayIso } from '../lib/format';
import { Alert, Field, Modal } from './ui';

export function PaymentModal({ bill, onClose, onSaved }: { bill: Bill; onClose: () => void; onSaved: () => Promise<void> }) {
  const outstanding = Math.max(0, moneyValue(bill.outstanding ?? Number(bill.totalAmount) - Number(bill.totalPaid)));
  const [amount, setAmount] = useState(String(outstanding));
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await recordPayment(bill.id, Number(amount), mode, paymentDate); await onSaved(); onClose(); }
    catch (caught) { setError((caught as Error).message || 'Could not record payment.'); }
    finally { setBusy(false); }
  };
  return <Modal title="Record a payment" description={`${bill.unitNumber} · ${bill.tenantName} · balance ${inr(outstanding)}`} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl bg-[#f6f6f2] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Outstanding balance</p><p className="mt-1 font-display text-2xl font-bold text-ink">{inr(outstanding)}</p></div>
      <Field label="Amount received (₹)" required type="number" min="0.01" max={outstanding} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
      <div><span className="field-label">Payment mode</span><div className="grid grid-cols-3 gap-2">{(['CASH', 'UPI', 'BANK'] as PaymentMode[]).map((item) => <button type="button" key={item} onClick={() => setMode(item)} className={`min-h-11 rounded-xl border text-sm font-semibold transition ${mode === item ? 'border-ink bg-[#edf1f5] text-ink ring-2 ring-ink/10' : 'border-slate-200 bg-white text-slate-500'}`}>{item === 'BANK' ? 'Bank' : item === 'CASH' ? 'Cash' : 'UPI'}</button>)}</div></div>
      <Field label="Payment date" required type="date" value={paymentDate} max={todayIso()} onChange={(event) => setPaymentDate(event.target.value)} />
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2 pt-1"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy || Number(amount) <= 0 || Number(amount) > outstanding} className="btn-primary flex-1">{busy ? 'Saving…' : 'Save payment'}</button></div>
    </form>
  </Modal>;
}
