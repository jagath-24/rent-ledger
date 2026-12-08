import { createContext, lazy, Suspense, useContext, useMemo, useState, type FormEvent } from 'react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Building2, FileClock, FileText, Home, LogOut, Menu, ReceiptIndianRupee, UsersRound, X } from 'lucide-react';
import { isDemoMode, hasSession, signIn, signOut } from './lib/api';
import { monthLabel, todayIso } from './lib/format';
import { BrandMark } from './components/ui';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((page) => ({ default: page.DashboardPage })));
const PropertiesPage = lazy(() => import('./pages/PropertiesPage').then((page) => ({ default: page.PropertiesPage })));
const TenantsPage = lazy(() => import('./pages/TenantsPage').then((page) => ({ default: page.TenantsPage })));
const BillingPage = lazy(() => import('./pages/BillingPage').then((page) => ({ default: page.BillingPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((page) => ({ default: page.HistoryPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((page) => ({ default: page.ReportsPage })));

interface AuthContextValue { logout: () => void }
const AuthContext = createContext<AuthContextValue>({ logout: () => undefined });
export const useRentLedgerAuth = () => useContext(AuthContext);

const navigation = [
  { to: '/dashboard', label: 'Overview', icon: Home },
  { to: '/properties', label: 'Properties & units', icon: Building2 },
  { to: '/tenants', label: 'Tenants', icon: UsersRound },
  { to: '/billing', label: 'Monthly billing', icon: ReceiptIndianRupee },
  { to: '/history', label: 'Bill history', icon: FileClock },
  { to: '/reports', label: 'Reports', icon: FileText },
];

function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
      onLogin();
    } catch (caught) {
      const message = (caught as { response?: { data?: { message?: string } }; message?: string }).response?.data?.message
        ?? (caught as { message?: string }).message ?? 'Could not sign in. Please try again.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="min-h-screen bg-[#f6f6f2] lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-ink lg:block">
        <img src="/chennai-home.jpg" alt="A courtyard home in Chennai" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#10213b] via-[#182b49]/45 to-[#182b49]/20" />
        <div className="relative flex h-full min-h-screen flex-col justify-between p-12 xl:p-16">
          <BrandMark inverse />
          <div className="max-w-lg pb-8 text-white">
            <p className="mb-4 text-xs font-bold uppercase tracking-[.22em] text-[#e9c992]">A quieter way to rent</p>
            <h1 className="font-display text-5xl font-semibold leading-[1.12] tracking-tight xl:text-[3.6rem]">Every month,<br />a little more settled.</h1>
            <p className="mt-5 max-w-md text-base leading-7 text-white/75">Keep your Chennai homes, meter readings and rent payments in one clear ledger.</p>
          </div>
          <a href="https://amazingarchitecture.com/mahouses/through-the-layers-chennai-india" target="_blank" rel="noreferrer" className="text-[11px] text-white/55 hover:text-white/80">Chennai home image · Ma|Houses / Amazing Architecture</a>
        </div>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-12 lg:hidden"><BrandMark /></div>
          <div className="mb-9">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#e5d8c2] bg-[#fbf6ec] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-[#8a642e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b88439]" />{isDemoMode ? 'Sample workspace' : 'Landlord sign in'}
            </div>
            <h2 className="font-display text-[2rem] font-bold tracking-tight text-ink">{isDemoMode ? 'Take a look around.' : 'Good to see you.'}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{isDemoMode ? 'Explore the dashboard with sample Chennai rental data.' : 'Sign in to your private RentLedger workspace.'}</p>
          </div>
          {isDemoMode ? (
            <div className="space-y-4">
              <button onClick={async () => { await signIn('', ''); onLogin(); }} className="btn-primary w-full">Open sample workspace <span aria-hidden="true">→</span></button>
              <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 text-sm leading-6 text-slate-500">
                <p className="font-semibold text-slate-700">Demo data, ready to explore</p>
                <p className="mt-1">Two properties · seven units · sample tenants and bills. Changes stay in this browser.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <label className="block"><span className="field-label">Admin email</span><input className="field" autoComplete="username" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
              <label className="block"><span className="field-label">Password</span><input className="field" autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></label>
              {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
              <button disabled={busy} className="btn-primary w-full">{busy ? 'Signing in…' : 'Sign in securely'} <span aria-hidden="true">→</span></button>
              <p className="text-center text-xs leading-5 text-slate-400">Your account is configured by your system administrator.</p>
            </form>
          )}
          <div className="mt-12 border-t border-slate-200 pt-5 text-xs text-slate-400">RentLedger Chennai <span className="px-1.5">·</span> Made for the monthly rhythm</div>
        </div>
      </section>
    </main>
  );
}

function AppShell({ onLogout }: { onLogout: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const current = navigation.find((item) => item.to === location.pathname);
  const currentMonth = monthLabel(todayIso().slice(0, 7));
  const links = (mobile = false) => navigation.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} onClick={() => setMobileOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${isActive ? 'bg-[#263d60] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-ink'} ${mobile ? 'flex-col gap-1 px-2 py-2 text-[10px]' : ''}`}>
      <Icon size={mobile ? 20 : 18} strokeWidth={1.9} /><span>{label}</span>
    </NavLink>
  ));
  return (
    <div className="min-h-screen bg-[#f6f6f2]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-slate-200/80 bg-white px-4 py-6 lg:flex">
        <div className="px-2"><BrandMark /></div>
        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Rent operations</div>
        <nav className="mt-3 flex flex-1 flex-col gap-1">{links()}</nav>
        <div className="rounded-2xl bg-[#f5f4ef] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#9a733b]"><ReceiptIndianRupee size={15} /></span>Current cycle</div>
          <p className="mt-3 text-sm font-bold text-slate-700">{currentMonth}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Readings and collections at a glance.</p>
        </div>
        <button onClick={onLogout} className="mt-3 flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-ink"><LogOut size={17} />Sign out</button>
      </aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white p-5 shadow-xl transition-transform lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between"><BrandMark /><button className="btn-quiet" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
        <nav className="mt-8 flex flex-1 flex-col gap-1">{links()}</nav>
        <button onClick={onLogout} className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-slate-500"><LogOut size={17} />Sign out</button>
      </aside>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/70 bg-[#f9f9f6]/90 px-4 backdrop-blur-md sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="btn-quiet -ml-2 lg:hidden"><Menu size={21} /></button>
            <div><p className="text-[11px] font-semibold text-slate-400">RentLedger <span className="px-1">/</span> <span className="text-slate-600">{current?.label ?? 'Workspace'}</span></p><p className="mt-0.5 hidden text-xs font-medium text-slate-500 sm:block">{currentMonth} <span className="px-1">·</span> Chennai, Tamil Nadu</p></div>
          </div>
          <div className="flex items-center gap-2.5">
            {isDemoMode && <span className="rounded-full border border-[#ead9bb] bg-[#fbf6ec] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#8a642e]">Sample data</span>}
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">JL</div>
            <button onClick={onLogout} title="Sign out" className="btn-quiet hidden sm:inline-flex"><LogOut size={16} /><span className="sr-only">Sign out</span></button>
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-68px)] max-w-[1450px] px-4 pb-28 pt-6 sm:px-7 sm:pt-8 lg:px-10 lg:pb-10">
          <Outlet />
        </main>
      </div>
      <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pb-[max(5px,env(safe-area-inset-bottom))] pt-1 backdrop-blur lg:hidden">
        {navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[9px] font-semibold ${isActive ? 'text-ink' : 'text-slate-400'}`}><Icon size={19} strokeWidth={2} /><span className="max-w-full truncate px-0.5">{label === 'Properties & units' ? 'Homes' : label === 'Monthly billing' ? 'Billing' : label === 'Bill history' ? 'History' : label}</span></NavLink>)}
      </nav>
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(hasSession());
  const auth = useMemo(() => ({ logout: () => { signOut(); setAuthenticated(false); } }), []);
  const loggedIn = () => setAuthenticated(true);
  return (
    <AuthContext.Provider value={auth}>
      <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-[#f6f6f2] px-5 text-sm font-semibold text-slate-500">Opening your ledger…</main>}>
      <Routes>
        <Route path="/login" element={authenticated ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={loggedIn} />} />
        <Route path="/" element={<Navigate to={authenticated ? '/dashboard' : '/login'} replace />} />
        <Route element={authenticated ? <AppShell onLogout={auth.logout} /> : <Navigate to="/login" replace />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/properties" element={<PropertiesPage />} />
          <Route path="/tenants" element={<TenantsPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
        <Route path="*" element={<Navigate to={authenticated ? '/dashboard' : '/login'} replace />} />
      </Routes>
      </Suspense>
    </AuthContext.Provider>
  );
}

export function ApplicationRouter() {
  return <BrowserRouter><App /></BrowserRouter>;
}
