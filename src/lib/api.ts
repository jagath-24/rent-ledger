import axios from 'axios';

export type Amount = number | string;
export type BillStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'ROLLED_FORWARD';
export type PaymentMode = 'CASH' | 'UPI' | 'BANK';

export interface Tenant {
  id: number;
  unitId: number;
  unitNumber: string;
  propertyName: string;
  name: string;
  phone: string;
  advance: Amount;
  moveInDate: string;
  vacateDate?: string | null;
  active: boolean;
}

export interface Unit {
  id: number;
  propertyId: number;
  unitNumber: string;
  monthlyRent: Amount;
  waterMaintenance: Amount;
  generalMaintenance: Amount;
  activeTenant?: Tenant | null;
  occupied?: boolean;
}

export interface Property {
  id: number;
  name: string;
  address: string;
  electricityRate: Amount;
  units: Unit[];
}

export interface Payment {
  id: number;
  billId: number;
  amount: Amount;
  mode: PaymentMode;
  paymentDate: string;
}

export interface Bill {
  id: number;
  unitId: number;
  unitNumber: string;
  propertyId: number;
  propertyName: string;
  tenantId: number;
  tenantName: string;
  tenantPhone: string;
  billingMonth: string;
  rent: Amount;
  waterMaintenance: Amount;
  generalMaintenance: Amount;
  meterPrevious: Amount;
  meterCurrent: Amount;
  electricityUnits: Amount;
  electricityRate: Amount;
  electricityCharge: Amount;
  previousDues: Amount;
  totalAmount: Amount;
  totalPaid: Amount;
  outstanding: Amount;
  status: BillStatus;
  rolledForward: boolean;
  payments: Payment[];
}

export interface MonthlyUnitPreview {
  unitId: number;
  unitNumber: string;
  tenantId?: number | null;
  tenantName?: string | null;
  tenantPhone?: string | null;
  active: boolean;
  monthlyRent: Amount;
  waterMaintenance: Amount;
  generalMaintenance: Amount;
  previousReading: Amount;
  currentReading?: Amount | null;
  electricityRate: Amount;
  previousDues: Amount;
  existingBill?: Bill | null;
}

export interface MonthlyPreview {
  propertyId: number;
  propertyName: string;
  month: string;
  units: MonthlyUnitPreview[];
}

export interface DashboardData {
  month: string;
  expected: Amount;
  collected: Amount;
  pendingDues: Amount;
  occupied: number;
  totalUnits: number;
  paidCount: number;
  partialCount: number;
  pendingCount: number;
  units: Array<{
    unitId: number;
    unitNumber: string;
    propertyName: string;
    tenantName?: string | null;
    totalAmount?: Amount | null;
    totalPaid?: Amount | null;
    outstanding?: Amount | null;
    status: 'PAID' | 'PARTIAL' | 'PENDING' | 'NOT_BILLED' | 'VACANT';
  }>;
}

export interface MonthlyReport {
  month: string;
  propertyName: string;
  expected: Amount;
  collected: Amount;
  outstanding: Amount;
  bills: Bill[];
}

interface DemoState {
  properties: Property[];
  tenants: Tenant[];
  bills: Bill[];
  readings: Array<{ unitId: number; month: string; reading: number }>;
  nextId: number;
}

export const isDemoMode = !import.meta.env.VITE_API_BASE_URL;
const TOKEN_KEY = 'rentledger-token';
const DEMO_KEY = 'rentledger-demo-data-v1';
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1', timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((response) => response, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.data && typeof error.response.data === 'object') {
    const message = (error.response.data as { message?: unknown }).message;
    if (typeof message === 'string' && message) error.message = message;
  }
  return Promise.reject(error);
});

const asNumber = (value: Amount | null | undefined): number => Number(value ?? 0);
const periodOf = (date = new Date()): string => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const priorPeriod = (period: string): string => {
  const [year, month] = period.split('-').map(Number);
  const date = new Date(year, month - 2, 1);
  return periodOf(date);
};
const statusOf = (total: number, paid: number, rolled = false): BillStatus => {
  if (rolled) return 'ROLLED_FORWARD';
  if (paid >= total && total > 0) return 'PAID';
  if (paid > 0) return 'PARTIAL';
  return 'PENDING';
};

function makeInitialDemoState(): DemoState {
  const current = periodOf();
  const last = priorPeriod(current);
  const properties: Property[] = [
    {
      id: 1,
      name: 'House A',
      address: 'Velachery, Chennai',
      electricityRate: 8,
      units: [
        { id: 1, propertyId: 1, unitNumber: 'A-01', monthlyRent: 18000, waterMaintenance: 800, generalMaintenance: 1200 },
        { id: 2, propertyId: 1, unitNumber: 'A-02', monthlyRent: 16500, waterMaintenance: 800, generalMaintenance: 1200 },
        { id: 3, propertyId: 1, unitNumber: 'A-03', monthlyRent: 17500, waterMaintenance: 800, generalMaintenance: 1200 },
        { id: 4, propertyId: 1, unitNumber: 'A-04', monthlyRent: 15000, waterMaintenance: 750, generalMaintenance: 1000 },
      ],
    },
    {
      id: 2,
      name: 'House B',
      address: 'Thiruvanmiyur, Chennai',
      electricityRate: 8.5,
      units: [
        { id: 5, propertyId: 2, unitNumber: 'B-01', monthlyRent: 22000, waterMaintenance: 900, generalMaintenance: 1400 },
        { id: 6, propertyId: 2, unitNumber: 'B-02', monthlyRent: 20000, waterMaintenance: 900, generalMaintenance: 1400 },
        { id: 7, propertyId: 2, unitNumber: 'B-03', monthlyRent: 19500, waterMaintenance: 850, generalMaintenance: 1300 },
      ],
    },
  ];
  const tenants: Tenant[] = [
    { id: 1, unitId: 1, unitNumber: 'A-01', propertyName: 'House A', name: 'Meera Krishnan', phone: '+91 90000 01001', advance: 90000, moveInDate: '2024-06-01', active: true },
    { id: 2, unitId: 2, unitNumber: 'A-02', propertyName: 'House A', name: 'Arun Kumar', phone: '+91 90000 01002', advance: 82500, moveInDate: '2025-02-15', active: true },
    { id: 3, unitId: 3, unitNumber: 'A-03', propertyName: 'House A', name: 'Nila Suresh', phone: '+91 90000 01003', advance: 87500, moveInDate: '2025-09-01', active: true },
    { id: 4, unitId: 5, unitNumber: 'B-01', propertyName: 'House B', name: 'Karthik Rajan', phone: '+91 90000 01004', advance: 110000, moveInDate: '2024-11-01', active: true },
    { id: 5, unitId: 6, unitNumber: 'B-02', propertyName: 'House B', name: 'Priya Anand', phone: '+91 90000 01005', advance: 100000, moveInDate: '2026-01-10', active: true },
  ];
  const readings = properties.flatMap((property) => property.units.map((unit) => ({
    unitId: unit.id,
    month: last,
    reading: 1480 + unit.id * 147,
  })));
  const bills: Bill[] = [
    { id: 1, unitId: 1, unitNumber: 'A-01', propertyId: 1, propertyName: 'House A', tenantId: 1, tenantName: 'Meera Krishnan', tenantPhone: '+91 90000 01001', billingMonth: current, rent: 18000, waterMaintenance: 800, generalMaintenance: 1200, meterPrevious: 1627, meterCurrent: 1712, electricityUnits: 85, electricityRate: 8, electricityCharge: 680, previousDues: 0, totalAmount: 20680, totalPaid: 20680, outstanding: 0, status: 'PAID', rolledForward: false, payments: [{ id: 1, billId: 1, amount: 20680, mode: 'UPI', paymentDate: `${current}-01` }] },
    { id: 2, unitId: 2, unitNumber: 'A-02', propertyId: 1, propertyName: 'House A', tenantId: 2, tenantName: 'Arun Kumar', tenantPhone: '+91 90000 01002', billingMonth: current, rent: 16500, waterMaintenance: 800, generalMaintenance: 1200, meterPrevious: 1774, meterCurrent: 1898, electricityUnits: 124, electricityRate: 8, electricityCharge: 992, previousDues: 0, totalAmount: 19492, totalPaid: 10000, outstanding: 9492, status: 'PARTIAL', rolledForward: false, payments: [{ id: 2, billId: 2, amount: 10000, mode: 'CASH', paymentDate: `${current}-02` }] },
    { id: 3, unitId: 3, unitNumber: 'A-03', propertyId: 1, propertyName: 'House A', tenantId: 3, tenantName: 'Nila Suresh', tenantPhone: '+91 90000 01003', billingMonth: current, rent: 17500, waterMaintenance: 800, generalMaintenance: 1200, meterPrevious: 1921, meterCurrent: 2038, electricityUnits: 117, electricityRate: 8, electricityCharge: 936, previousDues: 0, totalAmount: 20436, totalPaid: 0, outstanding: 20436, status: 'PENDING', rolledForward: false, payments: [] },
    { id: 4, unitId: 2, unitNumber: 'A-02', propertyId: 1, propertyName: 'House A', tenantId: 2, tenantName: 'Arun Kumar', tenantPhone: '+91 90000 01002', billingMonth: last, rent: 16500, waterMaintenance: 800, generalMaintenance: 1200, meterPrevious: 1670, meterCurrent: 1774, electricityUnits: 104, electricityRate: 8, electricityCharge: 832, previousDues: 0, totalAmount: 19332, totalPaid: 19332, outstanding: 0, status: 'PAID', rolledForward: false, payments: [{ id: 3, billId: 4, amount: 19332, mode: 'BANK', paymentDate: `${last}-04` }] },
  ];
  return { properties, tenants, bills, readings, nextId: 10 };
}

function getDemoState(): DemoState {
  try {
    const saved = localStorage.getItem(DEMO_KEY);
    if (saved) return JSON.parse(saved) as DemoState;
  } catch {
    localStorage.removeItem(DEMO_KEY);
  }
  const initial = makeInitialDemoState();
  localStorage.setItem(DEMO_KEY, JSON.stringify(initial));
  return initial;
}
function saveDemo(state: DemoState): void {
  localStorage.setItem(DEMO_KEY, JSON.stringify(state));
}
function enrichProperties(state: DemoState): Property[] {
  return state.properties.map((property) => ({
    ...property,
    units: property.units.map((unit) => ({
      ...unit,
      activeTenant: state.tenants.find((tenant) => tenant.unitId === unit.id && tenant.active) ?? null,
      occupied: state.tenants.some((tenant) => tenant.unitId === unit.id && tenant.active),
    })),
  }));
}
function outstandingOf(bill: Bill): number {
  return bill.rolledForward ? 0 : Math.max(0, asNumber(bill.totalAmount) - asNumber(bill.totalPaid));
}

export const moneyValue = asNumber;
export const monthString = periodOf;

export async function signIn(email: string, password: string): Promise<{ token: string; email: string }> {
  if (isDemoMode) {
    const token = 'sample-session';
    localStorage.setItem(TOKEN_KEY, token);
    return { token, email: email || 'landlord@rentledger.in' };
  }
  const { data } = await api.post('/auth/login', { email, password });
  localStorage.setItem(TOKEN_KEY, data.token);
  return { token: data.token, email: data.email };
}

export function signOut(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function hasSession(): boolean {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

export async function getProperties(): Promise<Property[]> {
  if (isDemoMode) return enrichProperties(getDemoState());
  const { data } = await api.get('/properties');
  return data;
}

export async function saveProperty(input: Omit<Property, 'id' | 'units'>, id?: number): Promise<Property> {
  if (isDemoMode) {
    const state = getDemoState();
    if (id) state.properties = state.properties.map((property) => property.id === id ? { ...property, ...input } : property);
    else state.properties.push({ ...input, id: state.nextId++, units: [] });
    saveDemo(state);
    return (await getProperties()).find((property) => property.id === (id ?? state.nextId - 1))!;
  }
  const { data } = id ? await api.put(`/properties/${id}`, input) : await api.post('/properties', input);
  return data;
}

export async function removeProperty(id: number): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    const property = state.properties.find((item) => item.id === id);
    if (!property) return;
    if (property.units.some((unit) => state.tenants.some((tenant) => tenant.unitId === unit.id) || state.bills.some((bill) => bill.unitId === unit.id))) {
      throw new Error('This property has tenant or billing history and cannot be deleted.');
    }
    state.properties = state.properties.filter((item) => item.id !== id);
    saveDemo(state);
    return;
  }
  await api.delete(`/properties/${id}`);
}

export async function saveUnit(propertyId: number, input: Omit<Unit, 'id' | 'propertyId' | 'activeTenant' | 'occupied'>, id?: number): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    const property = state.properties.find((item) => item.id === propertyId);
    if (!property) throw new Error('Property not found.');
    if (id) property.units = property.units.map((unit) => unit.id === id ? { ...unit, ...input } : unit);
    else property.units.push({ ...input, propertyId, id: state.nextId++ });
    saveDemo(state);
    return;
  }
  if (id) await api.put(`/units/${id}`, input);
  else await api.post(`/properties/${propertyId}/units`, input);
}

export async function updateUnitMaintenance(id: number, waterMaintenance: number, generalMaintenance: number): Promise<Unit> {
  if (isDemoMode) {
    const state = getDemoState();
    for (const property of state.properties) {
      const unit = property.units.find((u) => u.id === id);
      if (unit) { unit.waterMaintenance = waterMaintenance; unit.generalMaintenance = generalMaintenance; }
    }
    saveDemo(state);
    const all = enrichProperties(state);
    const found = all.flatMap((p) => p.units).find((u) => u.id === id);
    if (!found) throw new Error('Unit not found.');
    return found;
  }
  const { data } = await api.put(`/units/${id}/maintenance`, { waterMaintenance, generalMaintenance });
  return data;
}

export async function removeUnit(id: number): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    if (state.tenants.some((tenant) => tenant.unitId === id) || state.bills.some((bill) => bill.unitId === id)) throw new Error('This unit has tenant or billing history and cannot be deleted.');
    state.properties.forEach((property) => { property.units = property.units.filter((unit) => unit.id !== id); });
    saveDemo(state);
    return;
  }
  await api.delete(`/units/${id}`);
}

export async function getTenants(): Promise<Tenant[]> {
  if (isDemoMode) return getDemoState().tenants;
  const { data } = await api.get('/tenants');
  return data;
}

export async function saveTenant(input: Omit<Tenant, 'id' | 'unitNumber' | 'propertyName' | 'active' | 'vacateDate'>, id?: number): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    const property = state.properties.find((item) => item.units.some((unit) => unit.id === input.unitId));
    const unit = property?.units.find((item) => item.id === input.unitId);
    if (!unit || !property) throw new Error('Select a valid rental unit.');
    if (!id && state.tenants.some((tenant) => tenant.unitId === input.unitId && tenant.active)) throw new Error('This unit already has an active tenant.');
    if (id) state.tenants = state.tenants.map((tenant) => tenant.id === id ? { ...tenant, ...input } : tenant);
    else state.tenants.push({ ...input, id: state.nextId++, unitNumber: unit.unitNumber, propertyName: property.name, active: true });
    saveDemo(state);
    return;
  }
  if (id) await api.put(`/tenants/${id}`, input);
  else await api.post('/tenants', input);
}

export async function updateTenantDetails(id: number, input: { fullName: string; phone: string; advance: number; moveInDate: string }): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    state.tenants = state.tenants.map((tenant) =>
      tenant.id === id ? { ...tenant, name: input.fullName, phone: input.phone, advance: input.advance, moveInDate: input.moveInDate } : tenant
    );
    saveDemo(state);
    return;
  }
  await api.patch(`/tenants/${id}`, input);
}

export async function vacateTenant(id: number, vacateDate: string): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    state.tenants = state.tenants.map((tenant) => tenant.id === id ? { ...tenant, vacateDate, active: false } : tenant);
    saveDemo(state);
    return;
  }
  await api.post(`/tenants/${id}/vacate`, { vacateDate });
}

export async function removeTenant(id: number): Promise<void> {
  if (isDemoMode) {
    const state = getDemoState();
    if (state.bills.some((bill) => bill.tenantId === id)) throw new Error('Tenants with billing history must be kept in your records.');
    state.tenants = state.tenants.filter((tenant) => tenant.id !== id);
    saveDemo(state);
    return;
  }
  await api.delete(`/tenants/${id}`);
}

export async function getDashboard(month: string): Promise<DashboardData> {
  if (!isDemoMode) {
    const { data } = await api.get('/dashboard', { params: { month } });
    return data;
  }
  const state = getDemoState();
  const properties = enrichProperties(state);
  const bills = state.bills.filter((bill) => bill.billingMonth === month && !bill.rolledForward);
  const activeTenants = state.tenants.filter((tenant) => tenant.active);
  const units = properties.flatMap((property) => property.units.map((unit) => {
    const tenant = activeTenants.find((item) => item.unitId === unit.id);
    const bill = bills.find((item) => item.unitId === unit.id);
    return {
      unitId: unit.id,
      unitNumber: unit.unitNumber,
      propertyName: property.name,
      tenantName: tenant?.name,
      totalAmount: bill?.totalAmount,
      totalPaid: bill?.totalPaid,
      outstanding: bill ? outstandingOf(bill) : null,
      status: !tenant ? 'VACANT' as const : !bill ? 'NOT_BILLED' as const : bill.status as 'PAID' | 'PARTIAL' | 'PENDING',
    };
  }));
  const collected = bills.reduce((sum, bill) => sum + asNumber(bill.totalPaid), 0);
  const pendingDues = state.bills.reduce((sum, bill) => sum + outstandingOf(bill), 0);
  return {
    month,
    expected: bills.reduce((sum, bill) => sum + asNumber(bill.totalAmount), 0),
    collected,
    pendingDues,
    occupied: activeTenants.length,
    totalUnits: properties.reduce((sum, property) => sum + property.units.length, 0),
    paidCount: bills.filter((bill) => bill.status === 'PAID').length,
    partialCount: bills.filter((bill) => bill.status === 'PARTIAL').length,
    pendingCount: units.filter((unit) => unit.status === 'PENDING' || unit.status === 'NOT_BILLED').length,
    units,
  };
}

export async function getMonthlyPreview(propertyId: number, month: string): Promise<MonthlyPreview> {
  if (!isDemoMode) {
    const { data } = await api.get('/billing/monthly', { params: { propertyId, month } });
    return data;
  }
  const state = getDemoState();
  const property = enrichProperties(state).find((item) => item.id === propertyId);
  if (!property) throw new Error('Property not found.');
  return {
    propertyId,
    propertyName: property.name,
    month,
    units: property.units.map((unit) => {
      const tenant = state.tenants.find((item) => item.unitId === unit.id && item.active);
      const existingBill = state.bills.find((bill) => bill.unitId === unit.id && bill.billingMonth === month && !bill.rolledForward) ?? null;
      const lastReading = state.readings.filter((item) => item.unitId === unit.id && item.month < month).sort((a, b) => b.month.localeCompare(a.month))[0]?.reading ?? 0;
      const priorDues = state.bills.filter((bill) => bill.unitId === unit.id && bill.billingMonth < month && !bill.rolledForward).reduce((sum, bill) => sum + outstandingOf(bill), 0);
      return {
        unitId: unit.id,
        unitNumber: unit.unitNumber,
        tenantId: tenant?.id ?? null,
        tenantName: tenant?.name ?? null,
        tenantPhone: tenant?.phone ?? null,
        active: Boolean(tenant),
        monthlyRent: unit.monthlyRent,
        waterMaintenance: unit.waterMaintenance,
        generalMaintenance: unit.generalMaintenance,
        previousReading: existingBill?.meterPrevious ?? lastReading,
        currentReading: existingBill?.meterCurrent ?? null,
        electricityRate: property.electricityRate,
        previousDues: existingBill?.previousDues ?? priorDues,
        existingBill,
      };
    }),
  };
}

export async function generateBills(propertyId: number, month: string, readings: Array<{ unitId: number; currentReading: number }>): Promise<Bill[]> {
  if (!isDemoMode) {
    const { data } = await api.post('/billing/monthly/generate', { propertyId, month, readings });
    return data;
  }
  const state = getDemoState();
  const property = state.properties.find((item) => item.id === propertyId);
  if (!property) throw new Error('Property not found.');
  const generated: Bill[] = [];
  for (const entry of readings) {
    if (state.bills.some((bill) => bill.unitId === entry.unitId && bill.billingMonth === month && !bill.rolledForward)) continue;
    const unit = property.units.find((item) => item.id === entry.unitId);
    const tenant = state.tenants.find((item) => item.unitId === entry.unitId && item.active);
    if (!unit || !tenant) continue;
    const previousReading = state.readings.filter((item) => item.unitId === unit.id && item.month < month).sort((a, b) => b.month.localeCompare(a.month))[0]?.reading ?? 0;
    if (entry.currentReading < previousReading) throw new Error(`${unit.unitNumber}: current reading cannot be less than the previous reading (${previousReading}).`);
    const priorBills = state.bills.filter((bill) => bill.unitId === unit.id && bill.billingMonth < month && !bill.rolledForward);
    const previousDues = priorBills.reduce((sum, bill) => sum + outstandingOf(bill), 0);
    const unitsConsumed = entry.currentReading - previousReading;
    const electricityCharge = unitsConsumed * asNumber(property.electricityRate);
    const total = asNumber(unit.monthlyRent) + asNumber(unit.waterMaintenance) + asNumber(unit.generalMaintenance) + electricityCharge + previousDues;
    priorBills.forEach((bill) => { bill.rolledForward = true; bill.status = 'ROLLED_FORWARD'; });
    const bill: Bill = {
      id: state.nextId++, unitId: unit.id, unitNumber: unit.unitNumber, propertyId, propertyName: property.name,
      tenantId: tenant.id, tenantName: tenant.name, tenantPhone: tenant.phone, billingMonth: month,
      rent: unit.monthlyRent, waterMaintenance: unit.waterMaintenance, generalMaintenance: unit.generalMaintenance,
      meterPrevious: previousReading, meterCurrent: entry.currentReading, electricityUnits: unitsConsumed,
      electricityRate: property.electricityRate, electricityCharge, previousDues, totalAmount: total,
      totalPaid: 0, outstanding: total, status: 'PENDING', rolledForward: false, payments: [],
    };
    state.bills.push(bill);
    state.readings.push({ unitId: unit.id, month, reading: entry.currentReading });
    generated.push(bill);
  }
  saveDemo(state);
  return generated;
}

export async function recordPayment(billId: number, amount: number, mode: PaymentMode, paymentDate: string): Promise<Bill> {
  if (!isDemoMode) {
    const { data } = await api.post('/payments', { billId, amount, mode, paymentDate });
    return data;
  }
  const state = getDemoState();
  const bill = state.bills.find((item) => item.id === billId && !item.rolledForward);
  if (!bill) throw new Error('This bill is not open for payment.');
  const due = outstandingOf(bill);
  if (amount <= 0 || amount > due) throw new Error(`Enter a payment between ₹1 and ${Math.round(due).toLocaleString('en-IN')}.`);
  const payment: Payment = { id: state.nextId++, billId, amount, mode, paymentDate };
  bill.payments.push(payment);
  bill.totalPaid = asNumber(bill.totalPaid) + amount;
  bill.outstanding = Math.max(0, asNumber(bill.totalAmount) - asNumber(bill.totalPaid));
  bill.status = statusOf(asNumber(bill.totalAmount), asNumber(bill.totalPaid));
  saveDemo(state);
  return bill;
}

export async function getBills(filters: { unitId?: number; tenantId?: number }): Promise<Bill[]> {
  if (!isDemoMode) {
    const { data } = await api.get('/bills', { params: filters });
    return data;
  }
  return getDemoState().bills.filter((bill) => (!filters.unitId || bill.unitId === filters.unitId) && (!filters.tenantId || bill.tenantId === filters.tenantId)).sort((a, b) => b.billingMonth.localeCompare(a.billingMonth));
}

export async function getMonthlyReport(propertyId: number | undefined, month: string): Promise<MonthlyReport> {
  if (!isDemoMode) {
    const { data } = await api.get('/reports/monthly', { params: { propertyId, month } });
    return data;
  }
  const state = getDemoState();
  const property = propertyId ? state.properties.find((item) => item.id === propertyId) : null;
  const bills = state.bills.filter((bill) => bill.billingMonth === month && !bill.rolledForward && (!propertyId || bill.propertyId === propertyId));
  return {
    month,
    propertyName: property?.name ?? 'All properties',
    expected: bills.reduce((sum, bill) => sum + asNumber(bill.totalAmount), 0),
    collected: bills.reduce((sum, bill) => sum + asNumber(bill.totalPaid), 0),
    outstanding: bills.reduce((sum, bill) => sum + outstandingOf(bill), 0),
    bills,
  };
}

export async function downloadBillPdf(billId: number): Promise<void> {
  if (!isDemoMode) {
    const { data } = await api.get(`/bills/${billId}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(data as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rent-bill-${billId}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const bill = getDemoState().bills.find((item) => item.id === billId);
  if (!bill) throw new Error('Bill not found.');
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  doc.setFillColor(24, 43, 73);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RentLedger Chennai', 16, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('MONTHLY RENT STATEMENT', 16, 25);
  doc.setTextColor(31, 42, 55);
  doc.setFontSize(12);
  doc.text(`${bill.propertyName} · ${bill.unitNumber}`, 16, 48);
  doc.setFontSize(10);
  doc.text(`Billing period: ${bill.billingMonth}`, 16, 57);
  doc.text(`Tenant: ${bill.tenantName}`, 16, 66);
  doc.text(`Meter: ${bill.meterPrevious} → ${bill.meterCurrent} (${bill.electricityUnits} units)`, 16, 75);
  const rows = [
    ['Monthly rent', bill.rent], ['Water maintenance', bill.waterMaintenance], ['General maintenance', bill.generalMaintenance],
    [`Electricity (${bill.electricityUnits} × ₹${bill.electricityRate})`, bill.electricityCharge], ['Previous dues', bill.previousDues],
  ];
  let y = 94;
  rows.forEach(([label, value]) => {
    doc.text(String(label), 16, y);
    doc.text(`₹${asNumber(value as Amount).toLocaleString('en-IN')}`, 190, y, { align: 'right' });
    y += 10;
  });
  doc.setDrawColor(184, 132, 57);
  doc.line(16, y, 194, y);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Total bill', 16, y);
  doc.text(`₹${asNumber(bill.totalAmount).toLocaleString('en-IN')}`, 190, y, { align: 'right' });
  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.text('Paid', 16, y);
  doc.text(`₹${asNumber(bill.totalPaid).toLocaleString('en-IN')}`, 190, y, { align: 'right' });
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Balance due', 16, y);
  doc.text(`₹${outstandingOf(bill).toLocaleString('en-IN')}`, 190, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Thank you. Please contact your landlord if you have questions about this statement.', 16, 270);
  doc.save(`rent-bill-${bill.unitNumber}-${bill.billingMonth}.pdf`);
}

export interface MeterReading {
  id: number;
  unitId: number;
  readingMonth: string;
  previousReading: Amount;
  currentReading: Amount;
  unitsConsumed: Amount;
}

export async function getMeterReadings(unitId: number): Promise<MeterReading[]> {
  if (isDemoMode) {
    const state = getDemoState();
    return state.readings
      .filter((r) => r.unitId === unitId)
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((r, i) => ({
        id: -(unitId * 1000 + i),
        unitId,
        readingMonth: r.month + '-01',
        previousReading: r.reading - 100,
        currentReading: r.reading,
        unitsConsumed: 100,
      }));
  }
  const { data } = await api.get(`/units/${unitId}/meter-readings`);
  return data;
}

export async function addMeterReading(
  unitId: number,
  readingMonth: string,
  previousReading: number,
  currentReading: number,
): Promise<MeterReading> {
  if (isDemoMode) {
    const state = getDemoState();
    const monthKey = readingMonth.substring(0, 7);
    if (currentReading < previousReading) {
      throw new Error('Current reading must be greater than or equal to the previous reading.');
    }
    const id = state.nextId++;
    state.readings.push({ unitId, month: monthKey, reading: currentReading });
    saveDemo(state);
    return {
      id,
      unitId,
      readingMonth,
      previousReading,
      currentReading,
      unitsConsumed: currentReading - previousReading,
    };
  }
  const { data } = await api.post(`/units/${unitId}/meter-readings`, {
    readingMonth,
    previousReading,
    currentReading,
  });
  return data;
}

export async function exportMonthlyCsv(propertyId: number | undefined, month: string): Promise<void> {
  if (!isDemoMode) {
    const { data } = await api.get('/reports/monthly/export', { params: { propertyId, month }, responseType: 'blob' });
    const url = URL.createObjectURL(data as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rent-report-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const report = await getMonthlyReport(propertyId, month);
  const columns = ['Month', 'Property', 'Unit', 'Tenant', 'Rent', 'Water maintenance', 'General maintenance', 'Electricity units', 'Electricity', 'Previous dues', 'Total', 'Paid', 'Outstanding', 'Status'];
  const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = report.bills.map((bill) => [bill.billingMonth, bill.propertyName, bill.unitNumber, bill.tenantName, bill.rent, bill.waterMaintenance, bill.generalMaintenance, bill.electricityUnits, bill.electricityCharge, bill.previousDues, bill.totalAmount, bill.totalPaid, outstandingOf(bill), bill.status]);
  const csv = [columns, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rent-report-${month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
