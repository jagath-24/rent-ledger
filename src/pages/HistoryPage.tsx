import { useCallback, useEffect, useState } from 'react';
import { Download, ExternalLink, FileClock, MessageCircle, ReceiptIndianRupee } from 'lucide-react';
import { downloadBillPdf, getBills, getProperties, getTenants, moneyValue, type Bill, type Property, type Tenant } from '../lib/api';
import { inr, monthLabel, shortDate } from '../lib/format';
import { Alert, EmptyState, LoadingState, PageHeader, StatusPill } from '../components/ui';
import { PaymentModal } from '../components/PaymentModal';

export function HistoryPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [scope, setScope] = useState<'unit' | 'tenant'>('unit');
  const [unitId, setUnitId] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentBill, setPaymentBill] = useState<Bill | null>(null);
  const refresh = useCallback(async () => { setLoading(true); try { const [homes, people] = await Promise.all([getProperties(), getTenants()]); setProperties(homes); setTenants(people); const rows = await getBills({ unitId: scope === 'unit' && unitId ? Number(unitId) : undefined, tenantId: scope === 'tenant' && tenantId ? Number(tenantId) : undefined }); setBills(rows); setError(''); } catch (caught) { setError((caught as Error).message || 'Could not load bill history.'); } finally { setLoading(false); } }, [scope, unitId, tenantId]);
  useEffect(() => { void refresh(); }, [refresh]);
  const shareWhatsApp = (bill: Bill) => {
    const message = `Hello ${bill.tenantName}, your rent bill for ${monthLabel(bill.billingMonth)} at ${bill.propertyName} · ${bill.unitNumber} is ${inr(bill.totalAmount)}. Paid: ${inr(bill.totalPaid)}. Balance: ${inr(bill.outstanding)}. Thank you.`;
    const digits = bill.tenantPhone.replace(/\D/g, '');
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };
  return <>
    <PageHeader eyebrow="Your records, kept close" title="Bill history" description="Look up a unit's or tenant's past bills, then download or share a statement." />
    {error && <Alert>{error}</Alert>}
    <section className="panel mb-5 p-4 sm:p-5">
      <div className="flex flex-wrap gap-1 rounded-xl bg-[#f4f5f5] p-1 sm:inline-flex">{(['unit', 'tenant'] as const).map((item) => <button key={item} onClick={() => { setScope(item); setUnitId(''); setTenantId(''); }} className={`min-h-9 flex-1 rounded-lg px-4 text-xs font-bold capitalize transition sm:flex-none ${scope === item ? 'bg-white text-ink shadow-sm' : 'text-slate-500'}`}>By {item}</button>)}</div>
      <div className="mt-4 max-w-xl">
        {scope === 'unit' ? <label><span className="field-label">Choose a rental unit</span><select className="field" value={unitId} onChange={(event) => setUnitId(event.target.value)}><option value="">All units</option>{properties.map((property) => <optgroup key={property.id} label={property.name}>{property.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.unitNumber}</option>)}</optgroup>)}</select></label> : <label><span className="field-label">Choose a tenant</span><select className="field" value={tenantId} onChange={(event) => setTenantId(event.target.value)}><option value="">All tenants</option>{tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name} · {tenant.unitNumber}{tenant.active ? '' : ' (moved out)'}</option>)}</select></label>}
      </div>
    </section>
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5"><div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf1f5] text-ink"><FileClock size={17}/></span><div><h2 className="font-display text-sm font-bold text-ink">Statements</h2><p className="mt-0.5 text-[11px] text-slate-400">{bills.length} bill{bills.length === 1 ? '' : 's'} in this view</p></div></div></div>
      {loading && bills.length === 0 ? <LoadingState label="Loading past bills…"/> : bills.length === 0 ? <EmptyState title="No bills in this view yet" body="Bills appear here once you generate a monthly statement."/> : <div className="divide-y divide-slate-100">
        {bills.map((bill) => <article key={bill.id} className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-base font-bold text-ink">{bill.unitNumber} <span className="font-medium text-slate-300">·</span> {monthLabel(bill.billingMonth)}</h3><StatusPill status={bill.status}/></div><p className="mt-1 text-xs text-slate-500">{bill.propertyName} <span className="px-1">·</span> {bill.tenantName} <span className="px-1">·</span> {bill.tenantPhone}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400"><span>Meter {bill.meterPrevious} → {bill.meterCurrent} ({bill.electricityUnits} units)</span><span>{bill.payments.length} payment{bill.payments.length === 1 ? '' : 's'}</span>{bill.payments.length > 0 && <span>Latest {shortDate(bill.payments[0].paymentDate)}</span>}</div></div>
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0 sm:text-right"><div><p className="font-display text-lg font-bold tabular-nums text-ink">{inr(bill.totalAmount)}</p><p className="mt-0.5 text-[11px] text-slate-400">Balance {inr(bill.outstanding)}</p></div><div className="flex gap-1"><button onClick={() => void downloadBillPdf(bill.id)} title="Download bill PDF" className="btn-quiet !min-h-10 !px-2.5"><Download size={16}/><span className="sr-only">Download PDF</span></button><button onClick={() => shareWhatsApp(bill)} title="Share bill on WhatsApp" className="btn-quiet !min-h-10 !px-2.5 text-emerald-700"><MessageCircle size={16}/><span className="sr-only">Share on WhatsApp</span></button>{moneyValue(bill.outstanding) > 0 && !bill.rolledForward && <button onClick={() => setPaymentBill(bill)} className="btn-secondary !min-h-10 !px-3 text-xs"><ReceiptIndianRupee size={14}/>Pay</button>}</div></div>
          </div>
          {bill.payments.length > 0 && <div className="mt-4 rounded-xl bg-[#f8f8f5] px-3.5 py-3"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment history</p><div className="space-y-1.5">{bill.payments.map((payment) => <div key={payment.id} className="flex justify-between gap-3 text-xs"><span className="text-slate-500">{shortDate(payment.paymentDate)} · {payment.mode}</span><span className="font-semibold tabular-nums text-slate-700">{inr(payment.amount)}</span></div>)}</div></div>}
        </article>)}
      </div>}
    </section>
    <p className="mt-4 flex items-start gap-2 px-1 text-xs leading-5 text-slate-400"><ExternalLink size={14} className="mt-0.5 shrink-0"/>WhatsApp opens a message draft on your device. Review it and send it yourself.</p>
    {paymentBill && <PaymentModal bill={paymentBill} onClose={() => setPaymentBill(null)} onSaved={refresh}/>}
  </>;
}
