import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Pencil, Phone, Plus, Search, Trash2, UserRoundCheck, UserRoundX } from 'lucide-react';
import { getProperties, getTenants, removeTenant, saveTenant, updateTenantDetails, vacateTenant, type Property, type Tenant } from '../lib/api';
import { inr, shortDate, todayIso } from '../lib/format';
import { Alert, Field, LoadingState, Modal, Notice, PageHeader } from '../components/ui';

type TenantForm = { unitId: string; name: string; phone: string; advance: string; moveInDate: string };
type TenantEditForm = { fullName: string; phone: string; advance: string; moveInDate: string };
const blank: TenantForm = { unitId: '', name: '', phone: '', advance: '0', moveInDate: todayIso() };

export function TenantsPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [filter, setFilter] = useState<'active' | 'past'>('active');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<{ tenant?: Tenant } | null>(null);
  const [editModal, setEditModal] = useState<{ tenant: Tenant } | null>(null);
  const refresh = useCallback(async () => { setLoading(true); try { const [homes, people] = await Promise.all([getProperties(), getTenants()]); setProperties(homes); setTenants(people); setError(''); } catch (caught) { setError((caught as Error).message || 'Could not load tenants.'); } finally { setLoading(false); } }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const filtered = useMemo(() => tenants.filter((tenant) => tenant.active === (filter === 'active') && `${tenant.name} ${tenant.phone} ${tenant.unitNumber} ${tenant.propertyName}`.toLowerCase().includes(search.toLowerCase())), [tenants, filter, search]);
  const units = properties.flatMap((property) => property.units.map((unit) => ({ ...unit, propertyName: property.name })));
  const availableUnits = units.filter((unit) => !unit.activeTenant || unit.activeTenant.id === modal?.tenant?.id);
  const submit = async (form: TenantForm) => {
    await saveTenant({ unitId: Number(form.unitId), name: form.name.trim(), phone: form.phone.trim(), advance: Number(form.advance), moveInDate: form.moveInDate }, modal?.tenant?.id);
    setModal(null); setNotice(modal?.tenant ? 'Tenant details saved.' : 'Tenant added to the ledger.'); await refresh();
  };
  const submitEdit = async (form: TenantEditForm) => {
    if (!editModal) return;
    await updateTenantDetails(editModal.tenant.id, { fullName: form.fullName.trim(), phone: form.phone.trim(), advance: Number(form.advance), moveInDate: form.moveInDate });
    setEditModal(null); setNotice('Tenant details updated.'); await refresh();
  };
  const vacate = async (tenant: Tenant) => {
    const date = window.prompt(`Vacate date for ${tenant.name} (YYYY-MM-DD):`, todayIso());
    if (!date) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < tenant.moveInDate) { setError('Enter a valid vacate date on or after the move-in date.'); return; }
    try { await vacateTenant(tenant.id, date); setNotice(`${tenant.name} marked as moved out. Their rental history remains available.`); await refresh(); }
    catch (caught) { setError((caught as Error).message); }
  };
  const removePastTenant = async (tenant: Tenant) => {
    if (!window.confirm(`Delete ${tenant.name}'s tenant record? Records referenced by bills cannot be deleted.`)) return;
    try { await removeTenant(tenant.id); setNotice(`${tenant.name}'s tenant record was removed.`); await refresh(); }
    catch (caught) { setError((caught as Error).message); }
  };
  return <>
    <PageHeader eyebrow="People & tenancies" title="Tenants" description="Keep contact details, advances and move-in history in one place." action={<button onClick={() => setModal({})} className="btn-primary w-full sm:w-auto"><Plus size={17}/>Add tenant</button>} />
    {error && <Alert onDismiss={() => setError('')}>{error}</Alert>}{notice && <div className="mb-5"><Notice>{notice}</Notice></div>}
    <section className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex gap-1 rounded-xl bg-[#f4f5f5] p-1">{(['active', 'past'] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`min-h-9 rounded-lg px-3.5 text-xs font-bold capitalize transition ${filter === value ? 'bg-white text-ink shadow-sm' : 'text-slate-500'}`}>{value} <span className="ml-1 text-[10px] opacity-60">{tenants.filter((tenant) => tenant.active === (value === 'active')).length}</span></button>)}</div>
        <label className="relative block w-full sm:max-w-[250px]"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field !min-h-10 !py-2 !pl-9 text-sm" placeholder="Find a tenant or unit" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      {loading && tenants.length === 0 ? <LoadingState label="Loading tenants…" /> : filtered.length ? <div className="divide-y divide-slate-100">
        {filtered.map((tenant) => <article key={tenant.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-3.5"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tenant.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{tenant.active ? <UserRoundCheck size={20}/> : <UserRoundX size={20}/>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-base font-bold text-ink">{tenant.name}</h2><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tenant.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{tenant.active ? 'Current' : 'Moved out'}</span></div><p className="mt-1 text-xs text-slate-500">{tenant.propertyName} <span className="px-1">·</span> Unit {tenant.unitNumber}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400"><a className="inline-flex items-center gap-1 hover:text-ink" href={`tel:${tenant.phone}`}><Phone size={12}/>{tenant.phone}</a><span className="inline-flex items-center gap-1"><CalendarDays size={12}/>Since {shortDate(tenant.moveInDate)}</span>{tenant.vacateDate && <span className="inline-flex items-center gap-1">Moved out {shortDate(tenant.vacateDate)}</span>}</div></div></div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0"><div className="sm:text-right"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Advance held</p><p className="mt-0.5 text-sm font-bold text-ink">{inr(tenant.advance)}</p></div><div className="flex gap-2"><button onClick={() => setEditModal({ tenant })} aria-label={`Edit ${tenant.name}`} className="btn-secondary !min-h-9 !px-3 text-xs"><Pencil size={14}/>Edit</button>{tenant.active ? <button onClick={() => void vacate(tenant)} className="btn-secondary !min-h-9 !px-3 text-xs text-slate-600">Vacate</button> : <button onClick={() => void removePastTenant(tenant)} title="Delete only if no bills reference this tenant" className="btn-quiet !min-h-9 !px-2.5 text-slate-400"><Trash2 size={15}/><span className="sr-only">Delete tenant</span></button>}</div></div>
        </article>)}
      </div> : <div className="px-5 py-12 text-center"><p className="font-display font-bold text-ink">No {filter === 'active' ? 'active' : 'past'} tenants found</p><p className="mt-1 text-sm text-slate-500">{search ? 'Try another name, phone number or unit.' : 'Add a tenant to record a move-in.'}</p></div>}
    </section>
    <p className="mt-4 px-1 text-xs leading-5 text-slate-400">When a tenant moves out, their past bills and tenancy record remain in your history.</p>
    {modal && <TenantDialog key={modal.tenant?.id ?? 'new'} initial={modal.tenant ? { unitId: String(modal.tenant.unitId), name: modal.tenant.name, phone: modal.tenant.phone, advance: String(modal.tenant.advance), moveInDate: modal.tenant.moveInDate } : { ...blank, unitId: String(availableUnits[0]?.id ?? '') }} editing={Boolean(modal.tenant)} units={availableUnits} onClose={() => setModal(null)} onSave={submit}/>}
    {editModal && <EditTenantDialog key={editModal.tenant.id} tenant={editModal.tenant} onClose={() => setEditModal(null)} onSave={submitEdit}/>}
  </>;
}

function TenantDialog({ initial, editing, units, onClose, onSave }: { initial: TenantForm; editing: boolean; units: Array<{ id: number; unitNumber: string; propertyName: string }>; onClose: () => void; onSave: (form: TenantForm) => Promise<void> }) {
  const [form, setForm] = useState(initial); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { await onSave(form); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } };
  return <Modal title={editing ? 'Edit tenant details' : 'Add a tenant'} description="Record the tenancy and the advance received." onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <label className="block"><span className="field-label">Rental unit</span><select className="field" required value={form.unitId} onChange={(event) => setForm({ ...form, unitId: event.target.value })} disabled={editing}><option value="">Select an available unit</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.propertyName} · {unit.unitNumber}</option>)}</select>{editing && <p className="mt-1 text-[11px] text-slate-400">To change homes, vacate this tenancy and create a new one.</p>}</label>
      <Field label="Tenant name" required maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Full name" />
      <Field label="Phone number" required type="tel" maxLength={30} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91 9XXXXXXXXX" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Advance received (₹)" required type="number" min="0" step="0.01" value={form.advance} onChange={(event) => setForm({ ...form, advance: event.target.value })} /><Field label="Move-in date" required type="date" max={todayIso()} value={form.moveInDate} onChange={(event) => setForm({ ...form, moveInDate: event.target.value })} /></div>
      {error && <Alert>{error}</Alert>}<div className="flex gap-2 pt-2"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy || !units.some((unit) => String(unit.id) === form.unitId)} className="btn-primary flex-1">{busy ? 'Saving…' : editing ? 'Save details' : 'Add tenant'}</button></div>
    </form>
  </Modal>;
}

function EditTenantDialog({ tenant, onClose, onSave }: { tenant: Tenant; onClose: () => void; onSave: (form: TenantEditForm) => Promise<void> }) {
  const [form, setForm] = useState<TenantEditForm>({ fullName: tenant.name, phone: tenant.phone, advance: String(tenant.advance), moveInDate: tenant.moveInDate });
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { await onSave(form); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } };
  return <Modal title={`Edit tenant · ${tenant.name}`} description={`${tenant.propertyName} · Unit ${tenant.unitNumber}`} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <Field label="Full name" required maxLength={160} value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} placeholder="Full name" />
      <Field label="Phone number" required type="tel" maxLength={30} value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} placeholder="+91 9XXXXXXXXX" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Advance (₹)" required type="number" min="0" step="0.01" value={form.advance} onChange={(e) => setForm((prev) => ({ ...prev, advance: e.target.value }))} />
        <Field label="Move-in date" required type="date" max={todayIso()} value={form.moveInDate} onChange={(e) => setForm((prev) => ({ ...prev, moveInDate: e.target.value }))} />
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2 pt-2"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy} className="btn-primary flex-1">{busy ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  </Modal>;
}
