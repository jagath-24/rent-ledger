import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Gauge, RefreshCw, Save, Zap } from 'lucide-react';
import { downloadBillPdf, generateBills, getMonthlyPreview, getProperties, moneyValue, type Bill, type MonthlyPreview, type Property } from '../lib/api';
import { inr, monthLabel, todayIso } from '../lib/format';
import { Alert, LoadingState, PageHeader, StatusPill, Notice } from '../components/ui';
import { PaymentModal } from '../components/PaymentModal';

const activeMonth = () => todayIso().slice(0, 7);
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function BillingPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState<number | undefined>();
  const [month, setMonth] = useState(activeMonth());
  const [preview, setPreview] = useState<MonthlyPreview | null>(null);
  const [readings, setReadings] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [paymentBill, setPaymentBill] = useState<Bill | null>(null);
  const loadProperties = useCallback(async () => { const data = await getProperties(); setProperties(data); setPropertyId((current) => current ?? data[0]?.id); }, []);
  const refresh = useCallback(async () => {
    if (!propertyId) return;
    setLoading(true);
    try {
      const data = await getMonthlyPreview(propertyId, month);
      setPreview(data);
      setReadings(Object.fromEntries(data.units.map((unit) => [unit.unitId, unit.currentReading == null ? '' : String(unit.currentReading)])));
      setError('');
    } catch (caught) { setError((caught as Error).message || 'Could not load this billing period.'); }
    finally { setLoading(false); }
  }, [month, propertyId]);
  useEffect(() => { void loadProperties().catch((caught: Error) => setError(caught.message)); }, [loadProperties]);
  useEffect(() => { if (propertyId) void refresh(); }, [propertyId, month, refresh]);
  const drafts = useMemo(() => preview?.units.filter((unit) => unit.active && !unit.existingBill) ?? [], [preview]);
  const readyDrafts = drafts.filter((unit) => readings[unit.unitId] !== undefined && readings[unit.unitId].trim() !== '');
  const validDrafts = readyDrafts.filter((unit) => Number(readings[unit.unitId]) >= moneyValue(unit.previousReading));
  const changeReading = (unitId: number, value: string) => setReadings((current) => ({ ...current, [unitId]: value }));
  const estimate = (unitId: number, currentReading: string, unit: MonthlyPreview['units'][number]) => {
    const current = Number(currentReading || unit.previousReading);
    const usage = Math.max(0, current - moneyValue(unit.previousReading));
    const electricity = roundMoney(usage * moneyValue(unit.electricityRate));
    const total = roundMoney(moneyValue(unit.monthlyRent) + moneyValue(unit.waterMaintenance) + moneyValue(unit.generalMaintenance) + electricity + moneyValue(unit.previousDues));
    return { usage, electricity, total, invalid: current < moneyValue(unit.previousReading), unitId };
  };
  const saveBills = async () => {
    if (!preview || validDrafts.length === 0) { setError(readyDrafts.some((unit) => Number(readings[unit.unitId]) < moneyValue(unit.previousReading)) ? 'A current reading cannot be lower than its previous reading.' : 'Enter at least one current meter reading to generate a bill.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      const result = await generateBills(preview.propertyId, month, validDrafts.map((unit) => ({ unitId: unit.unitId, currentReading: Number(readings[unit.unitId]) })));
      setNotice(`${result.length} bill${result.length === 1 ? '' : 's'} generated for ${monthLabel(month)}. Previous open dues were carried forward.`);
      await refresh();
    } catch (caught) { setError((caught as Error).message || 'Could not generate bills.'); }
    finally { setSaving(false); }
  };
  const activeInProperty = properties.find((property) => property.id === propertyId);
  return <>
    <PageHeader eyebrow="Read, calculate, settle" title="Monthly billing" description="Enter the current electricity reading. The previous reading and bill total fill in automatically." action={<button onClick={() => void refresh()} className="btn-secondary w-full sm:w-auto"><RefreshCw size={15}/>Refresh</button>} />
    {error && <Alert onDismiss={() => setError('')}>{error}</Alert>}{notice && <div className="mb-5"><Notice>{notice}</Notice></div>}
    <div className="panel mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
      <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(190px,.9fr)_minmax(170px,.7fr)]">
        <label><span className="field-label">Property</span><select className="field" value={propertyId ?? ''} onChange={(event) => setPropertyId(Number(event.target.value))}>{properties.map((property) => <option value={property.id} key={property.id}>{property.name}</option>)}</select></label>
        <label><span className="field-label">Billing month</span><input className="field" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label>
      </div>
      <div className="rounded-xl bg-[#f5f4ef] px-3.5 py-3 text-xs text-slate-500"><span className="font-semibold text-slate-700">{activeInProperty?.name ?? 'Property'}</span><span className="mx-2 text-slate-300">·</span>₹{Number(activeInProperty?.electricityRate ?? 0).toFixed(2)} / electricity unit</div>
    </div>
    {loading && !preview ? <LoadingState label="Preparing this month’s readings…" /> : preview && <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1"><div><p className="font-display text-sm font-bold text-ink">{preview.propertyName} <span className="px-1 text-slate-300">/</span> {monthLabel(month)}</p><p className="mt-1 text-xs text-slate-400">{drafts.length} bills to prepare · {preview.units.length} rental units</p></div><div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500"><Gauge size={15}/> Previous reading is locked from the last month</div></div>
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card lg:block">
        <div className="overflow-x-auto"><table className="w-full min-w-[1060px] border-collapse text-left"><thead><tr className="bg-[#f8f8f5] text-[10px] font-bold uppercase tracking-[.11em] text-slate-400"><th className="px-4 py-3">Unit / tenant</th><th className="px-3 py-3">Previous read</th><th className="px-3 py-3">Current read</th><th className="px-3 py-3">Usage</th><th className="px-3 py-3">Electricity</th><th className="px-3 py-3">Fixed charges</th><th className="px-3 py-3">Prior dues</th><th className="px-4 py-3 text-right">Total / status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{preview.units.map((unit) => {
            const estimateNow = estimate(unit.unitId, readings[unit.unitId] ?? '', unit);
            const existing = unit.existingBill;
            return <tr key={unit.unitId} className={!unit.active ? 'bg-slate-50/60' : ''}><td className="px-4 py-4"><p className="text-sm font-bold text-ink">{unit.unitNumber}</p><p className="mt-1 text-xs text-slate-400">{unit.tenantName ?? 'Vacant unit'}</p></td><td className="px-3 py-4"><span className="text-sm font-semibold tabular-nums text-slate-600">{unit.previousReading}</span><p className="mt-0.5 text-[10px] text-slate-400">units</p></td><td className="px-3 py-4">{existing ? <span className="text-sm font-semibold tabular-nums text-slate-600">{existing.meterCurrent}</span> : unit.active ? <input type="number" min={Number(unit.previousReading)} step="0.001" inputMode="decimal" aria-label={`Current meter reading for ${unit.unitNumber}`} className={`w-[112px] rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums outline-none focus:ring-4 ${estimateNow.invalid ? 'border-rose-300 text-rose-700 focus:ring-rose-100' : 'border-slate-200 focus:border-ink/40 focus:ring-ink/5'}`} placeholder="Enter read" value={readings[unit.unitId] ?? ''} onChange={(event) => changeReading(unit.unitId, event.target.value)} /> : <span className="text-xs text-slate-400">—</span>}{estimateNow.invalid && <p className="mt-1 text-[10px] text-rose-600">Below previous</p>}</td><td className="px-3 py-4 text-sm tabular-nums text-slate-600">{unit.active ? estimateNow.usage : '—'}</td><td className="px-3 py-4 text-sm tabular-nums text-slate-600">{unit.active ? inr(existing?.electricityCharge ?? estimateNow.electricity) : '—'}</td><td className="px-3 py-4 text-xs leading-5 text-slate-500">{unit.active ? inr(moneyValue(unit.monthlyRent) + moneyValue(unit.waterMaintenance) + moneyValue(unit.generalMaintenance)) : '—'}</td><td className="px-3 py-4 text-xs text-slate-500">{unit.active ? inr(unit.previousDues) : '—'}</td><td className="px-4 py-4 text-right">{existing ? <><p className="text-sm font-bold tabular-nums text-ink">{inr(existing.totalAmount)}</p><div className="mt-1 flex justify-end items-center gap-1"><StatusPill status={existing.status}/><button onClick={() => void downloadBillPdf(existing.id)} title="Download PDF" className="btn-quiet !min-h-8 !px-2"><FileText size={14}/><span className="sr-only">Download PDF</span></button></div></> : unit.active ? <p className="text-sm font-bold tabular-nums text-ink">{inr(estimateNow.total)}</p> : <span className="text-xs text-slate-400">Not billed</span>}</td></tr>;
          })}</tbody>
        </table></div>
      </div>
      <div className="space-y-3 lg:hidden">{preview.units.map((unit) => {
        const quote = estimate(unit.unitId, readings[unit.unitId] ?? '', unit);
        const existing = unit.existingBill;
        return <article key={unit.unitId} className={`panel overflow-hidden ${!unit.active ? 'opacity-75' : ''}`}>
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4"><div><div className="flex items-center gap-2"><h3 className="font-display text-base font-bold text-ink">{unit.unitNumber}</h3>{existing && <StatusPill status={existing.status}/>}</div><p className="mt-1 text-xs text-slate-500">{unit.tenantName ?? 'Vacant unit'}</p></div><div className="text-right"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{existing ? 'Bill total' : 'Estimate'}</p><p className="mt-0.5 font-display text-lg font-bold tabular-nums text-ink">{inr(existing?.totalAmount ?? quote.total)}</p></div></div>
          <div className="grid grid-cols-2 gap-3 p-4">
            <div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Previous reading</p><p className="mt-1 text-sm font-bold tabular-nums text-slate-700">{unit.previousReading} <span className="text-[10px] font-medium text-slate-400">units</span></p></div>
            <label><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Current reading</span>{existing ? <p className="mt-1 text-sm font-bold tabular-nums text-slate-700">{existing.meterCurrent} <span className="text-[10px] font-medium text-slate-400">units</span></p> : unit.active ? <input type="number" min={Number(unit.previousReading)} step="0.001" inputMode="decimal" aria-label={`Current meter reading for ${unit.unitNumber}`} className={`mt-1 w-full rounded-lg border px-3 py-2.5 text-sm font-semibold tabular-nums outline-none ${quote.invalid ? 'border-rose-300 bg-rose-50' : 'border-slate-200 focus:border-ink/40 focus:ring-4 focus:ring-ink/5'}`} placeholder="Enter reading" value={readings[unit.unitId] ?? ''} onChange={(event) => changeReading(unit.unitId, event.target.value)} /> : <p className="mt-1 text-sm text-slate-400">Vacant</p>}{quote.invalid && <p className="mt-1 text-[10px] text-rose-600">Cannot be below previous reading</p>}</label>
            {unit.active && <><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Electricity · {existing?.electricityUnits ?? quote.usage} units</p><p className="mt-1 text-sm font-semibold text-slate-700">{inr(existing?.electricityCharge ?? quote.electricity)}</p></div><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Rent + maintenance</p><p className="mt-1 text-sm font-semibold text-slate-700">{inr(moneyValue(unit.monthlyRent) + moneyValue(unit.waterMaintenance) + moneyValue(unit.generalMaintenance))}</p></div><div className="col-span-2 flex items-center justify-between border-t border-slate-100 pt-2"><span className="text-xs text-slate-500">Prior dues carried forward</span><span className="text-sm font-bold text-slate-700">{inr(unit.previousDues)}</span></div></>}
          </div>
          {existing && moneyValue(existing.outstanding) > 0 && <div className="flex gap-2 border-t border-slate-100 bg-[#fafaf8] p-3"><button onClick={() => setPaymentBill(existing)} className="btn-primary flex-1 !min-h-10 text-xs">Record payment</button><button onClick={() => void downloadBillPdf(existing.id)} className="btn-secondary !min-h-10 !px-3 text-xs"><FileText size={15}/>PDF</button></div>}
          {existing && moneyValue(existing.outstanding) <= 0 && <div className="flex items-center gap-2 border-t border-slate-100 bg-emerald-50/50 px-4 py-3 text-xs font-semibold text-emerald-700"><CheckCircle2 size={15}/>Paid in full</div>}
        </article>;
      })}</div>
      {drafts.length > 0 && <div className="sticky bottom-[68px] z-10 mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:static sm:flex-row sm:items-center sm:justify-between sm:p-5"><div><p className="text-sm font-bold text-ink">Ready to create {validDrafts.length} bill{validDrafts.length === 1 ? '' : 's'}?</p><p className="mt-1 text-xs leading-5 text-slate-500">Each bill is saved once for {monthLabel(month)}. Existing bills won’t be duplicated.</p></div><button disabled={saving || validDrafts.length === 0} onClick={() => void saveBills()} className="btn-primary w-full sm:w-auto"><Save size={16}/>{saving ? 'Saving bills…' : `Generate ${validDrafts.length} bill${validDrafts.length === 1 ? '' : 's'}`}<ArrowRight size={15}/></button></div>}
      {drafts.length === 0 && <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm font-semibold text-emerald-800"><span className="inline-flex items-center gap-2"><CheckCircle2 size={17}/>All occupied units in this property have a bill for {monthLabel(month)}.</span></div>}
      {preview.units.every((unit) => !unit.active) && <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><Zap size={16}/>No active tenants in this property. Add a tenant before generating rent bills.</div>}
    </>}
    {paymentBill && <PaymentModal bill={paymentBill} onClose={() => setPaymentBill(null)} onSaved={refresh}/>}
  </>;
}
