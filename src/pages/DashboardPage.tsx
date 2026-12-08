import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Building2, CalendarDays, CircleDollarSign, Clock3, Plus, ReceiptIndianRupee, UsersRound } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { getDashboard, type DashboardData } from '../lib/api';
import { inr, monthLabel, todayIso } from '../lib/format';
import { Alert, LoadingState, PageHeader, StatusPill } from '../components/ui';

const currentMonth = () => todayIso().slice(0, 7);

function MetricCard({ label, value, detail, icon: Icon, tone = 'ink' }: { label: string; value: string; detail: string; icon: typeof CircleDollarSign; tone?: string }) {
  const tones: Record<string, string> = { ink: 'bg-[#eaf0f5] text-ink', green: 'bg-emerald-50 text-emerald-700', gold: 'bg-[#fbf4e8] text-[#9a733b]', rose: 'bg-rose-50 text-rose-700' };
  return <article className="panel p-4 sm:p-5"><div className="flex items-start justify-between"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}` }><Icon size={19} /></span><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">This month</span></div><p className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.8rem]">{value}</p><p className="mt-1 text-sm font-semibold text-slate-700">{label}</p><p className="mt-1 text-xs leading-5 text-slate-400">{detail}</p></article>;
}

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    setLoading(true);
    getDashboard(month).then((result) => { if (alive) { setData(result); setError(''); } }).catch((caught: { message?: string }) => { if (alive) setError(caught.message || 'Could not load the dashboard.'); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [month]);
  const chartData = data ? [{ label: 'Expected', amount: Number(data.expected) }, { label: 'Collected', amount: Number(data.collected) }, { label: 'Balance', amount: Math.max(0, Number(data.expected) - Number(data.collected)) }] : [];
  return <>
    <PageHeader eyebrow="Your homes, in order" title="This month, at a glance." description="A clear view of the rent cycle across your Chennai homes." action={<label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-600 shadow-sm"><CalendarDays size={16} className="text-slate-400"/><input aria-label="Dashboard month" type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="max-w-[145px] bg-transparent text-sm font-semibold text-ink outline-none" /></label>} />
    {error && <Alert>{error}</Alert>}
    {loading && !data ? <LoadingState /> : data && <>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <MetricCard label="Expected" value={inr(data.expected)} detail={`${monthLabel(month)} bill total`} icon={CircleDollarSign} />
        <MetricCard label="Collected" value={inr(data.collected)} detail={`${data.paidCount} paid · ${data.partialCount} part-paid`} icon={ArrowDownRight} tone="green" />
        <MetricCard label="Pending dues" value={inr(data.pendingDues)} detail={`${data.pendingCount} units need attention`} icon={Clock3} tone="rose" />
        <MetricCard label="Occupied homes" value={`${data.occupied} / ${data.totalUnits}`} detail="Active tenancies across both houses" icon={Building2} tone="gold" />
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_.9fr]">
        <article className="panel p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4"><div><h2 className="font-display text-base font-bold text-ink">Collections overview</h2><p className="mt-1 text-xs text-slate-400">Issued bills for {monthLabel(month)}</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f5f4ef] text-[#9a733b]"><ReceiptIndianRupee size={17}/></span></div>
          <div className="mt-5 h-[208px] w-full">
            {Number(data.expected) > 0 ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barSize={38}><CartesianGrid vertical={false} stroke="#edf0f2"/><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#7d8998', fontSize: 11 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill: '#9aa4b2', fontSize: 10 }} tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} /><Tooltip cursor={{ fill: '#f7f8f9' }} formatter={(value) => inr(Number(value))} contentStyle={{ border: '1px solid #e5e9ee', borderRadius: 12, fontSize: 12 }}/><Bar dataKey="amount" radius={[7, 7, 0, 0]}>{chartData.map((_, index) => <Cell key={index} fill={index === 1 ? '#6d997f' : index === 2 ? '#d7bd91' : '#314b70'} />)}</Bar></BarChart></ResponsiveContainer> : <div className="flex h-full flex-col items-center justify-center rounded-xl bg-[#f8f8f5] text-center"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400"><ReceiptIndianRupee size={17}/></span><p className="mt-3 text-sm font-semibold text-slate-600">No bills recorded for this month yet</p><button onClick={() => navigate('/billing')} className="mt-2 text-xs font-bold text-[#8a642e]">Start monthly billing →</button></div>}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-[#6d997f]"/>{Number(data.expected) > 0 ? `${Math.round(Number(data.collected) / Number(data.expected) * 100)}% of issued bills collected` : 'Create this month’s bills to see collection progress'}</div>
        </article>
        <article className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5"><div><h2 className="font-display text-base font-bold text-ink">Unit status</h2><p className="mt-1 text-xs text-slate-400">{monthLabel(month)}</p></div><button onClick={() => navigate('/billing')} className="btn-quiet !min-h-9 !px-2.5 text-xs">Billing <ArrowUpRight size={14}/></button></div>
          <div className="max-h-[330px] divide-y divide-slate-100 overflow-y-auto">
            {data.units.map((unit) => <div key={unit.unitId} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"><div className="min-w-0"><div className="flex items-center gap-2"><span className="text-sm font-bold text-ink">{unit.unitNumber}</span><span className="truncate text-[11px] text-slate-400">{unit.propertyName}</span></div><p className="mt-1 truncate text-xs text-slate-500">{unit.tenantName || 'No active tenant'}{unit.totalAmount ? ` · ${inr(unit.totalAmount)}` : ''}</p></div><StatusPill status={unit.status}/></div>)}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-[#fafaf8] px-4 py-3.5 sm:px-5"><div className="flex items-center gap-2 text-xs text-slate-500"><UsersRound size={15}/>{data.occupied} active tenancies</div><button onClick={() => navigate('/tenants')} className="text-xs font-bold text-[#8a642e]">Manage tenants <ArrowUpRight size={13} className="inline"/></button></div>
        </article>
      </section>
      <section className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#e8dfcf] bg-[#fbf7ef] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3"><span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#a47a3f]"><ReceiptIndianRupee size={18}/></span><div><p className="text-sm font-bold text-ink">Ready to close the month?</p><p className="mt-1 text-xs leading-5 text-slate-500">Record meter readings and prepare each tenant’s bill.</p></div></div>
        <button onClick={() => navigate('/billing')} className="btn-primary w-full sm:w-auto"><Plus size={16}/>Open monthly billing</button>
      </section>
    </>}
  </>;
}
