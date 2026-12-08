import { useCallback, useEffect, useState } from 'react';
import { ArrowDownToLine, CalendarRange, CircleDollarSign, FileSpreadsheet } from 'lucide-react';
import { exportMonthlyCsv, getMonthlyReport, getProperties, type MonthlyReport, type Property } from '../lib/api';
import { inr, monthLabel, todayIso } from '../lib/format';
import { Alert, EmptyState, LoadingState, PageHeader, StatusPill } from '../components/ui';

export function ReportsPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState('');
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const refresh = useCallback(async () => { setLoading(true); try { const result = await getMonthlyReport(propertyId ? Number(propertyId) : undefined, month); setReport(result); setError(''); } catch (caught) { setError((caught as Error).message || 'Could not prepare the report.'); } finally { setLoading(false); } }, [month, propertyId]);
  useEffect(() => { getProperties().then(setProperties).catch((caught: Error) => setError(caught.message)); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const exportCsv = async () => { setExporting(true); setError(''); try { await exportMonthlyCsv(propertyId ? Number(propertyId) : undefined, month); } catch (caught) { setError((caught as Error).message || 'Could not export CSV.'); } finally { setExporting(false); } };
  return <>
    <PageHeader eyebrow="The month, in numbers" title="Monthly report" description="A shareable summary of bills, collections and remaining balances." action={<button onClick={() => void exportCsv()} disabled={exporting || !report?.bills.length} className="btn-primary w-full sm:w-auto"><ArrowDownToLine size={16}/>{exporting ? 'Preparing…' : 'Export CSV'}</button>} />
    {error && <Alert>{error}</Alert>}
    <section className="panel mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
      <label><span className="field-label">Property</span><select className="field" value={propertyId} onChange={(event) => setPropertyId(event.target.value)}><option value="">All properties</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}</select></label>
      <label><span className="field-label">Report month</span><input className="field" type="month" value={month} onChange={(event) => setMonth(event.target.value)}/></label>
      <div className="flex h-11 items-center gap-2 rounded-xl bg-[#f5f4ef] px-3.5 text-xs font-semibold text-slate-600"><CalendarRange size={15} className="text-[#9a733b]"/>{monthLabel(month)}</div>
    </section>
    {loading && !report ? <LoadingState label="Gathering the month’s totals…"/> : report && <>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {[{ label: 'Expected from issued bills', value: report.expected, icon: FileSpreadsheet, color: 'text-ink bg-[#edf1f5]' }, { label: 'Collected', value: report.collected, icon: CircleDollarSign, color: 'text-emerald-700 bg-emerald-50' }, { label: 'Outstanding', value: report.outstanding, icon: CalendarRange, color: 'text-rose-700 bg-rose-50' }].map(({ label, value, icon: Icon, color }) => <article key={label} className="panel flex items-center gap-3.5 p-4 sm:p-5"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon size={18}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1 font-display text-xl font-bold tabular-nums text-ink">{inr(value)}</p></div></article>)}
      </div>
      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5"><div><h2 className="font-display text-base font-bold text-ink">{report.propertyName}</h2><p className="mt-1 text-xs text-slate-400">{monthLabel(month)} · {report.bills.length} issued bills</p></div><button onClick={() => void exportCsv()} disabled={exporting || !report.bills.length} className="btn-secondary !min-h-10 !px-3 text-xs sm:hidden"><ArrowDownToLine size={15}/>CSV</button></div>
        {report.bills.length === 0 ? <EmptyState title="No bills in this period" body="Generate monthly bills to see expected rent and collection totals here."/> : <div className="overflow-x-auto"><table className="w-full min-w-[790px] text-left"><thead><tr className="bg-[#f8f8f5] text-[10px] font-bold uppercase tracking-[.11em] text-slate-400"><th className="px-4 py-3">Unit / tenant</th><th className="px-3 py-3">Rent & charges</th><th className="px-3 py-3">Electricity</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Collected</th><th className="px-3 py-3">Balance</th><th className="px-4 py-3 text-right">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{report.bills.map((bill) => <tr key={bill.id}><td className="px-4 py-3.5"><p className="text-sm font-bold text-ink">{bill.unitNumber}</p><p className="mt-0.5 text-xs text-slate-400">{bill.tenantName}</p></td><td className="px-3 py-3.5 text-xs text-slate-600">{inr(Number(bill.rent) + Number(bill.waterMaintenance) + Number(bill.generalMaintenance))}</td><td className="px-3 py-3.5 text-xs text-slate-600">{inr(bill.electricityCharge)} <span className="text-slate-400">· {bill.electricityUnits} u</span></td><td className="px-3 py-3.5 text-sm font-bold text-ink">{inr(bill.totalAmount)}</td><td className="px-3 py-3.5 text-sm text-slate-600">{inr(bill.totalPaid)}</td><td className="px-3 py-3.5 text-sm font-semibold text-slate-600">{inr(bill.outstanding)}</td><td className="px-4 py-3.5 text-right"><StatusPill status={bill.status}/></td></tr>)}</tbody><tfoot className="bg-[#fafaf8]"><tr className="text-sm font-bold text-ink"><td className="px-4 py-3.5" colSpan={3}>Month total</td><td className="px-3 py-3.5">{inr(report.expected)}</td><td className="px-3 py-3.5">{inr(report.collected)}</td><td className="px-3 py-3.5">{inr(report.outstanding)}</td><td className="px-4 py-3.5 text-right"><span className="inline-flex items-center gap-1 rounded-full bg-[#f1f2f3] px-2 py-1 text-[10px] font-bold text-slate-600">{report.bills.length} bills</span></td></tr></tfoot></table></div>}
      </section>
      <div className="mt-4 flex items-start gap-2 px-1 text-xs leading-5 text-slate-400"><FileSpreadsheet size={14} className="mt-0.5 shrink-0"/>CSV includes unit-level charges, payment totals, balances and status for the selected month.</div>
    </>}
  </>;
}
