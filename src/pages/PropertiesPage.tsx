import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, MapPin, Pencil, Plus, Trash2, Zap } from 'lucide-react';
import { addMeterReading, getMeterReadings, getProperties, removeProperty, removeUnit, saveProperty, saveUnit, updateUnitMaintenance, type MeterReading, type Property, type Unit } from '../lib/api';
import { inr } from '../lib/format';
import { Alert, Field, LoadingState, Modal, Notice, PageHeader } from '../components/ui';

type PropertyForm = { name: string; address: string; electricityRate: string };
type UnitForm = { unitNumber: string; monthlyRent: string; waterMaintenance: string; generalMaintenance: string };
type MaintenanceForm = { waterMaintenance: string; generalMaintenance: string };
const emptyProperty: PropertyForm = { name: '', address: '', electricityRate: '8.00' };
const emptyUnit: UnitForm = { unitNumber: '', monthlyRent: '', waterMaintenance: '0', generalMaintenance: '0' };

export function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [propertyModal, setPropertyModal] = useState<{ item?: Property } | null>(null);
  const [unitModal, setUnitModal] = useState<{ property: Property; unit?: Unit } | null>(null);
  const [maintenanceModal, setMaintenanceModal] = useState<{ unit: Unit } | null>(null);
  const [meterModal, setMeterModal] = useState<{ unit: Unit } | null>(null);
  const refresh = useCallback(async () => { setLoading(true); try { setProperties(await getProperties()); setError(''); } catch (caught) { setError((caught as Error).message || 'Could not load properties.'); } finally { setLoading(false); } }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const propertyCount = properties.length;
  const totalUnits = properties.reduce((sum, property) => sum + property.units.length, 0);
  const occupied = properties.reduce((sum, property) => sum + property.units.filter((unit) => unit.activeTenant).length, 0);
  const submitProperty = async (form: PropertyForm) => {
    await saveProperty({ name: form.name.trim(), address: form.address.trim(), electricityRate: Number(form.electricityRate) }, propertyModal?.item?.id);
    setPropertyModal(null); setNotice(propertyModal ? 'Property details updated.' : 'Property added to your ledger.'); await refresh();
  };
  const submitUnit = async (form: UnitForm) => {
    if (!unitModal) return;
    await saveUnit(unitModal.property.id, { unitNumber: form.unitNumber.trim(), monthlyRent: Number(form.monthlyRent), waterMaintenance: Number(form.waterMaintenance), generalMaintenance: Number(form.generalMaintenance) }, unitModal.unit?.id);
    setUnitModal(null); setNotice(unitModal.unit ? 'Unit charges updated.' : 'Rental unit added.'); await refresh();
  };
  const submitMaintenance = async (form: MaintenanceForm) => {
    if (!maintenanceModal) return;
    await updateUnitMaintenance(maintenanceModal.unit.id, Number(form.waterMaintenance), Number(form.generalMaintenance));
    setMaintenanceModal(null); setNotice('Maintenance costs updated.'); await refresh();
  };
  const removeHome = async (property: Property) => {
    if (!window.confirm(`Delete ${property.name}? Properties with units or history cannot be deleted.`)) return;
    try { await removeProperty(property.id); setNotice(`${property.name} removed.`); await refresh(); } catch (caught) { setError((caught as Error).message); }
  };
  const removeRentalUnit = async (unit: Unit) => {
    if (!window.confirm(`Delete unit ${unit.unitNumber}? Units with tenancy or billing history are retained.`)) return;
    try { await removeUnit(unit.id); setNotice(`${unit.unitNumber} removed.`); await refresh(); } catch (caught) { setError((caught as Error).message); }
  };
  return <>
    <PageHeader eyebrow="The places you care for" title="Properties & units" description="Keep each home's rates and rental spaces up to date." action={<button onClick={() => setPropertyModal({})} className="btn-primary w-full sm:w-auto"><Plus size={17}/>Add property</button>} />
    {error && <Alert onDismiss={() => setError('')}>{error}</Alert>}{notice && <div className="mb-5"><Notice>{notice}</Notice></div>}
    <section className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-4">
      {[{ label: 'Properties', value: propertyCount }, { label: 'Rental units', value: totalUnits }, { label: 'Occupied', value: `${occupied}/${totalUnits}` }].map((item) => <div key={item.label} className="panel px-3 py-3.5 sm:px-5 sm:py-4"><p className="font-display text-xl font-bold text-ink sm:text-2xl">{item.value}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-[.11em] text-slate-400 sm:text-xs">{item.label}</p></div>)}
    </section>
    {loading && properties.length === 0 ? <LoadingState label="Loading properties…" /> : <div className="space-y-5">
      {properties.map((property) => <article key={property.id} className="panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#edf1f5] text-ink"><Building2 size={20}/></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg font-bold text-ink">{property.name}</h2><span className="rounded-full bg-[#f5f4ef] px-2 py-0.5 text-[10px] font-bold text-slate-500">{property.units.length} units</span></div><p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13}/>{property.address}</p></div></div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end"><span className="inline-flex items-center gap-1.5 rounded-lg bg-[#fbf7ef] px-2.5 py-2 text-xs font-bold text-[#8a642e]"><Zap size={14}/>₹{Number(property.electricityRate).toFixed(2)} / unit</span><button onClick={() => setPropertyModal({ item: property })} className="btn-secondary !min-h-9 !px-3 !py-2 text-xs"><Pencil size={14}/>Edit</button><button onClick={() => void removeHome(property)} aria-label={`Delete ${property.name}`} disabled={property.units.length > 0} title={property.units.length > 0 ? 'Remove units and history first' : 'Delete property'} className="btn-secondary !min-h-9 !px-3 !py-2 text-xs text-slate-500"><Trash2 size={14}/></button></div>
        </div>
        {property.units.length > 0 ? <div className="grid gap-0 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {property.units.map((unit, index) => <div key={unit.id} className={`p-4 sm:p-5 ${index > 1 ? 'sm:border-t sm:border-slate-100' : ''} ${index % 2 === 1 ? 'sm:border-l-0' : ''}`}>
            <div className="flex items-start justify-between gap-3"><div><p className="font-display text-base font-bold text-ink">{unit.unitNumber}</p><p className="mt-1 text-xs text-slate-400">{unit.activeTenant ? `Tenant · ${unit.activeTenant.name}` : 'Vacant unit'}</p></div><div className="flex gap-1"><button onClick={() => setMeterModal({ unit })} aria-label={`Meter readings for ${unit.unitNumber}`} title="Meter readings" className="btn-quiet !min-h-9 !px-2.5 text-amber-600"><Zap size={15}/></button><button onClick={() => setUnitModal({ property, unit })} aria-label={`Edit ${unit.unitNumber}`} className="btn-quiet !min-h-9 !px-2.5"><Pencil size={15}/></button><button onClick={() => void removeRentalUnit(unit)} disabled={Boolean(unit.activeTenant)} title={unit.activeTenant ? 'Vacate the tenant first' : 'Delete unit'} aria-label={`Delete ${unit.unitNumber}`} className="btn-quiet !min-h-9 !px-2.5 text-slate-400"><Trash2 size={15}/></button></div></div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Rent</p><p className="mt-1 text-xs font-bold text-slate-700">{inr(unit.monthlyRent)}</p></div><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Water</p><p className="mt-1 text-xs font-bold text-slate-700">{inr(unit.waterMaintenance)}</p></div><div className="flex items-start justify-between gap-1"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Maintenance</p><p className="mt-1 text-xs font-bold text-slate-700">{inr(unit.generalMaintenance)}</p></div><button onClick={() => setMaintenanceModal({ unit })} aria-label={`Edit maintenance for ${unit.unitNumber}`} title="Edit maintenance costs" className="btn-quiet !min-h-7 !px-1.5 mt-0.5 shrink-0 text-slate-400"><Pencil size={13}/></button></div></div>
          </div>)}
          <div className="flex min-h-[78px] items-center justify-center border-t border-slate-100 p-3 sm:col-span-2"><button onClick={() => setUnitModal({ property })} className="btn-quiet !min-h-10 text-xs"><Plus size={15}/>Add a rental unit</button></div>
        </div> : <div className="flex flex-col items-center justify-center px-5 py-8 text-center"><p className="text-sm font-semibold text-slate-600">No units yet</p><p className="mt-1 text-xs text-slate-400">Add the rental units within this property.</p><button onClick={() => setUnitModal({ property })} className="btn-primary mt-4 !min-h-10 !py-2 text-xs"><Plus size={15}/>Add first unit</button></div>}
      </article>)}
      {properties.length === 0 && <div className="panel p-8 text-center"><p className="font-display font-bold text-ink">No properties yet</p><p className="mt-1 text-sm text-slate-500">Add your first Chennai property to begin.</p></div>}
    </div>}
    {propertyModal && <PropertyDialog key={propertyModal.item?.id ?? 'new'} initial={propertyModal.item ? { name: propertyModal.item.name, address: propertyModal.item.address, electricityRate: String(propertyModal.item.electricityRate) } : emptyProperty} editing={Boolean(propertyModal.item)} onClose={() => setPropertyModal(null)} onSave={submitProperty}/>}
    {unitModal && <UnitDialog key={unitModal.unit?.id ?? 'new'} initial={unitModal.unit ? { unitNumber: unitModal.unit.unitNumber, monthlyRent: String(unitModal.unit.monthlyRent), waterMaintenance: String(unitModal.unit.waterMaintenance), generalMaintenance: String(unitModal.unit.generalMaintenance) } : emptyUnit} propertyName={unitModal.property.name} onClose={() => setUnitModal(null)} onSave={submitUnit}/>}
    {maintenanceModal && <MaintenanceDialog key={maintenanceModal.unit.id} unit={maintenanceModal.unit} onClose={() => setMaintenanceModal(null)} onSave={submitMaintenance}/>}
    {meterModal && <MeterReadingsDialog key={meterModal.unit.id} unit={meterModal.unit} onClose={() => setMeterModal(null)}/>}
  </>;
}

function PropertyDialog({ initial, editing, onClose, onSave }: { initial: PropertyForm; editing: boolean; onClose: () => void; onSave: (form: PropertyForm) => Promise<void> }) {
  const [form, setForm] = useState(initial); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { await onSave(form); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } };
  return <Modal title={editing ? 'Edit property' : 'Add a property'} description="Property name, Chennai address, and electricity rate." onClose={onClose}><form onSubmit={submit} className="space-y-4">
    <Field label="Property name" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. House A" />
    <Field label="Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Neighbourhood, Chennai" />
    <Field label="Electricity rate per unit (₹)" required type="number" min="0" step="0.01" value={form.electricityRate} onChange={(e) => setForm({ ...form, electricityRate: e.target.value })} />
    {error && <Alert>{error}</Alert>}<div className="flex gap-2 pt-2"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy} className="btn-primary flex-1">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add property'}</button></div>
  </form></Modal>;
}

function UnitDialog({ initial, propertyName, onClose, onSave }: { initial: UnitForm; propertyName: string; onClose: () => void; onSave: (form: UnitForm) => Promise<void> }) {
  const [form, setForm] = useState(initial); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const set = (key: keyof UnitForm, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { await onSave(form); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } };
  return <Modal title={initial.unitNumber ? `Edit ${initial.unitNumber}` : 'Add a rental unit'} description={`${propertyName} · monthly charges per unit`} onClose={onClose}><form onSubmit={submit} className="space-y-4">
    <Field label="Unit number" required maxLength={40} value={form.unitNumber} onChange={(e) => set('unitNumber', e.target.value)} placeholder="e.g. A-01" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Monthly rent (₹)" required type="number" min="0" step="0.01" value={form.monthlyRent} onChange={(e) => set('monthlyRent', e.target.value)} /><Field label="Water maintenance (₹)" required type="number" min="0" step="0.01" value={form.waterMaintenance} onChange={(e) => set('waterMaintenance', e.target.value)} /><Field label="General maintenance (₹)" required type="number" min="0" step="0.01" value={form.generalMaintenance} onChange={(e) => set('generalMaintenance', e.target.value)} /></div>
    {error && <Alert>{error}</Alert>}<div className="flex gap-2 pt-2"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy} className="btn-primary flex-1">{busy ? 'Saving…' : 'Save unit'}</button></div>
  </form></Modal>;
}

function MaintenanceDialog({ unit, onClose, onSave }: { unit: Unit; onClose: () => void; onSave: (form: MaintenanceForm) => Promise<void> }) {
  const [form, setForm] = useState<MaintenanceForm>({ waterMaintenance: String(unit.waterMaintenance), generalMaintenance: String(unit.generalMaintenance) });
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { await onSave(form); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } };
  return <Modal title={`Edit maintenance · ${unit.unitNumber}`} description="Update monthly water and general maintenance costs for this unit." onClose={onClose}><form onSubmit={submit} className="space-y-4">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Water Maintenance (₹)" required type="number" min="0" step="0.01" value={form.waterMaintenance} onChange={(e) => setForm((prev) => ({ ...prev, waterMaintenance: e.target.value }))} />
      <Field label="General Maintenance (₹)" required type="number" min="0" step="0.01" value={form.generalMaintenance} onChange={(e) => setForm((prev) => ({ ...prev, generalMaintenance: e.target.value }))} />
    </div>
    {error && <Alert>{error}</Alert>}<div className="flex gap-2 pt-2"><button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button><button disabled={busy} className="btn-primary flex-1">{busy ? 'Saving…' : 'Save changes'}</button></div>
  </form></Modal>;
}

type MeterForm = { readingMonth: string; previousReading: string; currentReading: string };
const emptyMeterForm = (): MeterForm => {
  const now = new Date();
  return { readingMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, previousReading: '', currentReading: '' };
};

function MeterReadingsDialog({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<MeterForm>(emptyMeterForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const prev = Number(form.previousReading) || 0;
  const curr = Number(form.currentReading) || 0;
  const preview = form.currentReading && form.previousReading ? curr - prev : null;

  const load = async () => {
    setLoading(true);
    try { setReadings(await getMeterReadings(unit.id)); } catch { /* ignore */ } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [unit.id]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(''); setSaved(false);
    try {
      await addMeterReading(unit.id, form.readingMonth, Number(form.previousReading), Number(form.currentReading));
      setSaved(true);
      setForm(emptyMeterForm());
      await load();
    } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };

  const fmt = (v: number | string) => Number(v).toFixed(3).replace(/\.?0+$/, '');

  return <Modal title={`Meter Readings · ${unit.unitNumber}`} description="Record monthly electricity meter readings for this unit." onClose={onClose} wide>
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-100 bg-[#fafafa] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Add new reading</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Reading month" required type="date" value={form.readingMonth} onChange={(e) => setForm((prev) => ({ ...prev, readingMonth: e.target.value }))} />
          <Field label="Previous reading" required type="number" min="0" step="0.001" placeholder="e.g. 1480" value={form.previousReading} onChange={(e) => setForm((prev) => ({ ...prev, previousReading: e.target.value }))} />
          <Field label="Current reading" required type="number" min="0" step="0.001" placeholder="e.g. 1612" value={form.currentReading} onChange={(e) => setForm((prev) => ({ ...prev, currentReading: e.target.value }))} />
        </div>
        {preview !== null && <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${preview < 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}><Zap size={15}/>{preview < 0 ? `Invalid: current reading is less than previous` : `${fmt(preview)} units consumed`}</div>}
        {error && <Alert>{error}</Alert>}
        {saved && <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">Reading saved.</div>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save reading'}</button>
      </form>

      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Reading history</p>
        {loading ? <div className="flex justify-center py-6 text-sm text-slate-400">Loading…</div>
          : readings.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">No readings recorded yet.</p>
          : <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-100 bg-[#f8f8f8]"><th className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">Month</th><th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">Previous</th><th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">Current</th><th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">Consumed</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{readings.map((r) => <tr key={r.id}><td className="px-3 py-2.5 font-medium text-ink">{r.readingMonth.substring(0, 7)}</td><td className="px-3 py-2.5 text-right text-slate-600">{fmt(r.previousReading)}</td><td className="px-3 py-2.5 text-right text-slate-600">{fmt(r.currentReading)}</td><td className="px-3 py-2.5 text-right font-semibold text-amber-700"><span className="inline-flex items-center gap-1"><Zap size={12}/>{fmt(r.unitsConsumed)}</span></td></tr>)}</tbody>
            </table>
          </div>}
      </div>
    </div>
  </Modal>;
}
