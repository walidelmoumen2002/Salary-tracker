import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Expense, Category, FixedExpense, DEFAULT_CATEGORIES, Debt, SavingsGoal } from './types';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { QuickAdd, QuickAddMode } from './components/QuickAdd';
import { ExpenseDashboard } from './components/ExpenseDashboard';
import { ThemeProvider } from './contexts/ThemeContext';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import { UpdatePassword } from './components/UpdatePassword';
import type { Session, User } from '@supabase/supabase-js';
import { FixedExpenses } from './components/FixedExpenses';
import { DebtManager } from './components/DebtManager';
import { SavingsGoals } from './components/SavingsGoals';
import { MobileNav, Page } from './components/Nav';
import { Sidebar } from './components/Sidebar';
import { BudgetManager } from './components/BudgetManager';
import { MonthlyReport } from './components/MonthlyReport';
import { History } from './components/History';
import { BudgetSplit } from './components/BudgetSplit';
import { Toast, ToastData } from './components/Toast';
import { CategoryGlyph, TrashIcon, PlusIcon, CheckIcon } from './components/icons';
import { formatCurrency, getErrorMessage, currentMonthKey, formatMonthLabel, nextMonthStartLabel } from './lib/utils';

// ── Trend chart (cumulative spend for the current month) ────────────────────
function TrendChart({ expenses, budget }: { expenses: Expense[]; budget: number }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = now.getDate();

  const perDay = new Array(daysInMonth + 2).fill(0);
  expenses.forEach(e => { perDay[parseInt(e.date.slice(-2), 10)] += e.amount; });

  const series: number[] = [];
  let run = 0;
  for (let d = 1; d <= today; d++) { run += perDay[d]; series.push(run); }

  const W = 720, H = 180, padB = 8, padT = 12;
  const maxY = Math.max(budget, run) * 1.08 || 1;
  const sx = (day: number) => ((day - 1) / Math.max(daysInMonth - 1, 1)) * W;
  const sy = (v: number) => padT + (1 - v / maxY) * (H - padB - padT);

  const pts = series.map((v, i) => [sx(i + 1), sy(v)] as const);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = pts.length > 1 ? `${line} L ${pts[pts.length - 1][0]} ${H - padB} L 0 ${H - padB} Z` : '';
  // An even pace would spend the whole budget by the last day.
  const pace = `M 0 ${sy(0)} L ${W} ${sy(budget)}`;
  const last = pts[pts.length - 1];
  const monthShort = now.toLocaleDateString('en-US', { month: 'short' });

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" className="overflow-visible" role="img"
        aria-label={`Spent ${formatCurrency(run)} by day ${today}, against an even pace to ${formatCurrency(budget)}`}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-color)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent-color)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={H - padB} y2={H - padB} stroke="var(--line)" />
        {budget > 0 && <path d={pace} stroke="var(--faint)" strokeWidth="1.5" strokeDasharray="4 6" fill="none" vectorEffect="non-scaling-stroke" />}
        {area && <path d={area} fill="url(#trendFill)" />}
        {line && <path d={line} fill="none" stroke="var(--accent-color)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
        {last && <circle cx={last[0]} cy={last[1]} r="5" fill="var(--surface)" stroke="var(--accent-color)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="flex justify-between mt-2 text-xs" style={{ color: 'var(--faint)' }}>
        <span>{monthShort} 1</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: 'var(--faint)' }} /> even pace</span>
        <span>{monthShort} {daysInMonth}</span>
      </div>
    </div>
  );
}

// ── Category breakdown ──────────────────────────────────────────────────────
function CategoryBreakdown({ expenses }: { expenses: Expense[] }) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const totals = Object.entries(
    expenses.reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + e.amount; return acc; }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (totals.length === 0) {
    return <p className="py-6 text-sm" style={{ color: 'var(--muted-ink)' }}>Categories show up here once you log something.</p>;
  }

  const max = totals[0][1];
  return (
    <ul className="space-y-3.5">
      {totals.map(([cat, value]) => (
        <li key={cat} className="flex items-center gap-3">
          <span className="h-9 w-9 flex-shrink-0 rounded-full flex items-center justify-center" style={{ background: 'var(--surface-2)', color: 'var(--muted-ink)' }}>
            <CategoryGlyph category={cat} size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium truncate text-ink">{cat}</span>
              <span className="num text-sm font-semibold text-ink">{formatCurrency(value)}</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: 'var(--accent-color)' }} />
            </div>
          </div>
          <span className="text-xs w-9 text-right" style={{ color: 'var(--faint)' }}>{total ? Math.round((value / total) * 100) : 0}%</span>
        </li>
      ))}
    </ul>
  );
}

// ── Recent expense row ──────────────────────────────────────────────────────
function dayLabel(iso: string) {
  const d = new Date(iso + 'T12:00:00');
  const t = new Date(); t.setHours(12, 0, 0, 0);
  const diff = Math.round((t.getTime() - d.getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function RecentRow({ exp, onDelete, fresh }: { key?: React.Key; exp: Expense; onDelete: (id: string) => void; fresh?: boolean }) {
  return (
    <li className={`group flex items-center gap-3.5 py-3 px-2 -mx-2 rounded-[12px] ${fresh ? 'flash' : ''}`}>
      <span className="h-10 w-10 flex-shrink-0 rounded-full flex items-center justify-center" style={{ background: 'var(--surface-2)', color: 'var(--muted-ink)' }}>
        <CategoryGlyph category={exp.category} size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.95rem] font-medium truncate text-ink">{exp.description}</p>
        <p className="text-[0.8rem]" style={{ color: 'var(--muted-ink)' }}>{exp.category} · {dayLabel(exp.date)}</p>
      </div>
      <span className="num font-semibold text-ink">{formatCurrency(exp.amount)}</span>
      <button
        onClick={() => onDelete(exp.id)}
        className="h-8 w-8 rounded-full flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition-opacity hover:text-[var(--warn-color)]"
        style={{ color: 'var(--faint)' }}
        aria-label={`Delete ${exp.description}`}
      >
        <TrashIcon size={15} />
      </button>
    </li>
  );
}

const CardBox = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <section className={'card p-5 sm:p-6 ' + className}>{children}</section>
);

const CardTitleRow = ({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-3 mb-4">
    <div>
      <h2 className="text-[1.15rem] font-bold text-ink">{title}</h2>
      {sub && <p className="text-sm mt-0.5" style={{ color: 'var(--muted-ink)' }}>{sub}</p>}
    </div>
    {right}
  </div>
);

// ── Main App ────────────────────────────────────────────────────────────────
const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [salary, setSalaryState] = useState<number>(7000);
  const [categories, setCategories] = useState<Category[]>([...DEFAULT_CATEGORIES]);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<QuickAddMode>('expense');
  const [isUpdatePasswordOpen, setIsUpdatePasswordOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  // The month the dashboard is reporting on. Rolls over on its own so a session
  // left open across the 1st starts the new month from zero.
  const [activeMonth, setActiveMonth] = useState<string>(currentMonthKey);

  const showToast = useCallback((message: string, onAction?: () => void, actionLabel?: string) => {
    setToast({ id: Date.now(), message, onAction, actionLabel });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  const openAdd = useCallback((mode: QuickAddMode = 'expense') => { setAddMode(mode); setAddOpen(true); }, []);
  const closeAdd = useCallback(() => setAddOpen(false), []);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveMonth(prev => {
        const now = currentMonthKey();
        return now === prev ? prev : now;
      });
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // "N" opens the add sheet from anywhere, unless you're typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openAdd('expense'); }
      if (e.key === 'b' || e.key === 'B') { e.preventDefault(); openAdd('bill'); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openAdd]);

  const handleGlobalError = useCallback((error: any) => {
    console.error('Global Error:', error);
    const msg = getErrorMessage(error);
    setGlobalError(msg);
    if (!msg.includes('Unable to connect')) setTimeout(() => setGlobalError(null), 5000);
  }, []);

  useEffect(() => {
    const getSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(session);
        setUser(session?.user ?? null);
      } catch (error) {
        if ((error as any).message === 'Failed to fetch') handleGlobalError(error);
      } finally {
        setLoading(false);
      }
    };
    getSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') setIsUpdatePasswordOpen(true);
    });
    return () => subscription.unsubscribe();
  }, [handleGlobalError]);

  const fetchData = useCallback(async (u: User) => {
    setGlobalError(null);
    try {
      const { data: profile } = await supabase.from('profiles').select('salary').eq('id', u.id).maybeSingle();
      if (profile?.salary) setSalaryState(profile.salary);

      const { data: expensesData, error: expErr } = await supabase.from('expenses').select('*').eq('user_id', u.id);
      if (expErr) throw expErr;
      if (expensesData) setExpenses(expensesData.map(e => ({ ...e, id: e.id.toString() })));

      const { data: catData } = await supabase.from('categories').select('name').eq('user_id', u.id);
      if (catData) setCategories([...new Set([...DEFAULT_CATEGORIES, ...catData.map(c => c.name)])]);

      const { data: fixedData, error: fixErr } = await supabase.from('fixed_expenses').select('*').eq('user_id', u.id);
      if (fixErr) throw fixErr;
      if (fixedData) setFixedExpenses(fixedData.map(e => ({ ...e, id: e.id.toString() })));

      const { data: debtsData } = await supabase.from('debts').select('*').eq('user_id', u.id);
      if (debtsData) setDebts(debtsData.map(d => ({ ...d, id: d.id.toString() })));

      const { data: savingsData } = await supabase.from('savings_goals').select('*').eq('user_id', u.id);
      if (savingsData) setSavingsGoals(savingsData.map(s => ({ ...s, id: s.id.toString() })));
    } catch (error) { handleGlobalError(error); }
  }, [handleGlobalError]);

  useEffect(() => {
    if (user) {
      fetchData(user);
    } else {
      setExpenses([]); setSalaryState(7000); setCategories([...DEFAULT_CATEGORIES]);
      setFixedExpenses([]); setDebts([]); setSavingsGoals([]);
    }
  }, [user, fetchData]);

  const insertExpense = useCallback(async (expense: Omit<Expense, 'id'>): Promise<Expense | null> => {
    if (!user) return null;
    try {
      const { data, error } = await supabase.from('expenses').insert([{ ...expense, user_id: user.id }]).select();
      if (error) throw error;
      if (!data) return null;
      const created = { ...data[0], id: data[0].id.toString() } as Expense;
      setExpenses(prev => [...prev, created]);
      return created;
    } catch (error) { handleGlobalError(error); return null; }
  }, [user, handleGlobalError]);

  const deleteRow = useCallback(async (id: string) => {
    const { error } = await supabase.from('expenses').delete().match({ id });
    if (error) throw error;
    setExpenses(prev => prev.filter(e => e.id !== id));
  }, []);

  const addExpense = useCallback(async (expense: Omit<Expense, 'id'>) => {
    const created = await insertExpense(expense);
    if (!created) return false;
    setFreshId(created.id);
    showToast(`Added ${formatCurrency(created.amount)} · ${created.category}`, () => {
      deleteRow(created.id).catch(handleGlobalError);
    });
    return true;
  }, [insertExpense, deleteRow, showToast, handleGlobalError]);

  const deleteExpense = useCallback(async (id: string) => {
    const victim = expenses.find(e => e.id === id);
    try {
      await deleteRow(id);
      if (victim) {
        const { id: _drop, user_id: _u, ...rest } = victim;
        showToast(`Deleted ${victim.description}`, () => { insertExpense(rest); });
      }
    } catch (error) { handleGlobalError(error); }
  }, [expenses, deleteRow, insertExpense, showToast, handleGlobalError]);

  const addFixedExpense = useCallback(async (task: string, amount: number, paid: boolean) => {
    if (!user) return false;
    try {
      const { data, error } = await supabase
        .from('fixed_expenses')
        .insert({ task, amount, user_id: user.id, is_completed: paid })
        .select()
        .single();
      if (error) throw error;
      if (data) setFixedExpenses(prev => [...prev, { ...data, id: data.id.toString() }]);
      showToast(`Added bill · ${task}`);
      return true;
    } catch (error) { handleGlobalError(error); return false; }
  }, [user, showToast, handleGlobalError]);

  const toggleBill = useCallback(async (bill: FixedExpense) => {
    setFixedExpenses(prev => prev.map(b => b.id === bill.id ? { ...b, is_completed: !b.is_completed } : b));
    const { error } = await supabase.from('fixed_expenses').update({ is_completed: !bill.is_completed }).match({ id: bill.id });
    if (error) {
      setFixedExpenses(prev => prev.map(b => b.id === bill.id ? { ...b, is_completed: bill.is_completed } : b));
      handleGlobalError(error);
    }
  }, [handleGlobalError]);

  const updateSalary = useCallback(async (newSalary: number) => {
    if (!user) return;
    try {
      const { data, error: uErr } = await supabase.from('profiles').update({ salary: newSalary }).eq('id', user.id).select();
      if (!uErr && (!data || data.length === 0)) {
        const { error: iErr } = await supabase.from('profiles').insert({ id: user.id, salary: newSalary });
        if (iErr) throw iErr;
      } else if (uErr) throw uErr;
      setSalaryState(newSalary);
      showToast('Salary updated');
    } catch (error) { handleGlobalError(error); }
  }, [user, showToast, handleGlobalError]);

  const addCategory = useCallback(async (category: Category) => {
    if (!user || categories.includes(category)) return;
    try {
      const { error } = await supabase.from('categories').insert([{ name: category, user_id: user.id }]);
      if (error) throw error;
      setCategories(prev => [...prev, category]);
    } catch (error) { handleGlobalError(error); }
  }, [user, categories, handleGlobalError]);

  const deleteCategory = useCallback(async (category: Category) => {
    if (!user || DEFAULT_CATEGORIES.includes(category as any)) return;
    try {
      const { error } = await supabase.from('categories').delete().eq('name', category).eq('user_id', user.id);
      if (error) throw error;
      setCategories(prev => prev.filter(c => c !== category));
    } catch (error) { handleGlobalError(error); }
  }, [user, handleGlobalError]);

  // Everything on the dashboard is scoped to the active month, so the totals
  // start over each time a new month begins. Nothing is deleted — past months
  // stay readable under History.
  const monthExpenses = useMemo(() => expenses.filter(e => e.date.startsWith(activeMonth)), [expenses, activeMonth]);
  const totalExpenses = useMemo(() => monthExpenses.reduce((s, e) => s + e.amount, 0), [monthExpenses]);
  const billsTotal = useMemo(() => fixedExpenses.reduce((s, b) => s + (b.amount || 0), 0), [fixedExpenses]);
  const recentExpenses = useMemo(() => [...monthExpenses].sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)).slice(0, 6), [monthExpenses]);
  const monthLabel = useMemo(() => formatMonthLabel(activeMonth, false), [activeMonth]);
  const resetsOn = useMemo(() => nextMonthStartLabel(activeMonth), [activeMonth]);
  const daysLeft = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  }, [activeMonth]);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px]" style={{ borderColor: 'var(--line)', borderTopColor: 'var(--accent-color)' }} aria-label="Loading" />
      </div>
    );
  }

  if (!session) {
    return (
      <ThemeProvider defaultTheme="light" storageKey="salary-tracker-theme">
        <Auth />
      </ThemeProvider>
    );
  }

  const pageAction: Partial<Record<Page, { label: string; onClick: () => void }>> = {
    expenses:      { label: 'Add expense', onClick: () => openAdd('expense') },
    fixedExpenses: { label: 'Add bill',    onClick: () => openAdd('bill') },
  };
  const subtitles: Partial<Record<Page, string>> = {
    dashboard:     `${formatMonthLabel(activeMonth)} · resets ${resetsOn}`,
    fixedExpenses: 'Rent, subscriptions and anything else that repeats every month',
    history:       'Every month you have logged, newest first',
  };
  const unpaid = fixedExpenses.filter(b => !b.is_completed);

  return (
    <ThemeProvider defaultTheme="light" storageKey="salary-tracker-theme">
      <div className="flex min-h-screen bg-paper">
        <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} onAdd={() => openAdd('expense')} email={user?.email} />

        <div className="flex-1 flex flex-col min-w-0">
          <Header
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            action={pageAction[currentPage]}
            subtitle={subtitles[currentPage]}
            email={user?.email}
          />

          {globalError && (
            <div className="mx-5 md:mx-10 mb-2 px-4 py-3 rounded-[12px] text-sm font-medium" role="alert" style={{ background: 'var(--warn-soft)', color: 'var(--warn-color)' }}>
              {globalError}
            </div>
          )}

          <main className="flex-1 px-4 sm:px-5 md:px-10 pt-2 pb-28 md:pb-12 w-full max-w-[1240px] mx-auto">
            {currentPage === 'dashboard' && (
              <div className="space-y-4 md:space-y-5">
                <SummaryCards
                  salary={salary}
                  setSalary={updateSalary}
                  billsTotal={billsTotal}
                  spent={totalExpenses}
                  monthLabel={monthLabel}
                  resetsOn={resetsOn}
                  daysLeft={daysLeft}
                  onAdd={() => openAdd('expense')}
                />

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 md:gap-5">
                  <CardBox className="xl:col-span-2">
                    <CardTitleRow
                      title="Recent expenses"
                      sub={recentExpenses.length ? `${monthExpenses.length} logged in ${monthLabel}` : undefined}
                      right={recentExpenses.length > 0 && (
                        <button onClick={() => setCurrentPage('expenses')} className="text-sm font-semibold" style={{ color: 'var(--accent-color)' }}>See all</button>
                      )}
                    />
                    {recentExpenses.length === 0 ? (
                      <div className="py-10 flex flex-col items-center text-center">
                        <p className="text-ink font-medium">Nothing logged in {monthLabel} yet</p>
                        <p className="text-sm mt-1 mb-4" style={{ color: 'var(--muted-ink)' }}>Log your first expense — it takes two taps.</p>
                        <button onClick={() => openAdd('expense')} className="inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-semibold" style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }}>
                          <PlusIcon size={16} /> Add expense
                        </button>
                      </div>
                    ) : (
                      <ul>
                        {recentExpenses.map(e => <RecentRow key={e.id} exp={e} onDelete={deleteExpense} fresh={e.id === freshId} />)}
                      </ul>
                    )}
                  </CardBox>

                  <CardBox>
                    <CardTitleRow
                      title="Bills this month"
                      sub={fixedExpenses.length ? (unpaid.length ? `${unpaid.length} still to pay` : 'All paid') : undefined}
                      right={
                        <button onClick={() => openAdd('bill')} className="h-8 w-8 rounded-full border flex items-center justify-center" style={{ borderColor: 'var(--line)', color: 'var(--muted-ink)' }} aria-label="Add bill">
                          <PlusIcon size={15} />
                        </button>
                      }
                    />
                    {fixedExpenses.length === 0 ? (
                      <p className="text-sm py-4" style={{ color: 'var(--muted-ink)' }}>
                        Add rent, phone or subscriptions once — they're set aside every month.
                      </p>
                    ) : (
                      <ul className="space-y-1">
                        {[...fixedExpenses].sort((a, b) => Number(a.is_completed) - Number(b.is_completed)).slice(0, 6).map(b => (
                          <li key={b.id}>
                            <button onClick={() => toggleBill(b)} className="w-full flex items-center gap-3 py-2 text-left" aria-pressed={b.is_completed}>
                              <span
                                className="h-6 w-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors"
                                style={{ borderColor: b.is_completed ? 'var(--accent-color)' : 'var(--line)', background: b.is_completed ? 'var(--accent-color)' : 'transparent', color: 'var(--accent-ink)' }}
                              >
                                {b.is_completed && <CheckIcon size={13} />}
                              </span>
                              <span className={`flex-1 text-[0.95rem] truncate ${b.is_completed ? 'line-through' : ''}`} style={{ color: b.is_completed ? 'var(--faint)' : 'var(--ink)' }}>{b.task}</span>
                              <span className="num text-sm font-semibold" style={{ color: b.is_completed ? 'var(--faint)' : 'var(--ink)' }}>{formatCurrency(b.amount)}</span>
                            </button>
                          </li>
                        ))}
                        {fixedExpenses.length > 6 && (
                          <li><button onClick={() => setCurrentPage('fixedExpenses')} className="text-sm font-semibold pt-2" style={{ color: 'var(--accent-color)' }}>All {fixedExpenses.length} bills</button></li>
                        )}
                      </ul>
                    )}
                  </CardBox>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 md:gap-5">
                  <CardBox className="xl:col-span-2">
                    <CardTitleRow
                      title="Spending pace"
                      sub={`Running total for ${monthLabel} against an even pace`}
                      right={<p className="num text-xl font-bold text-ink">{formatCurrency(totalExpenses)}</p>}
                    />
                    <TrendChart expenses={monthExpenses} budget={Math.max(salary - billsTotal, 0)} />
                  </CardBox>

                  <CardBox>
                    <CardTitleRow title="Where it went" sub={`Top categories in ${monthLabel}`} />
                    <CategoryBreakdown expenses={monthExpenses} />
                  </CardBox>
                </div>

                <CardBox>
                  <BudgetSplit
                    salary={salary}
                    fixedExpenses={fixedExpenses}
                    monthExpenses={monthExpenses}
                    monthLabel={monthLabel}
                    compact
                  />
                </CardBox>
              </div>
            )}

            {currentPage === 'expenses' && (
              <ExpenseDashboard expenses={expenses} deleteExpense={deleteExpense} categories={categories} />
            )}
            {currentPage === 'fixedExpenses' && <FixedExpenses fixedExpenses={fixedExpenses} setFixedExpenses={setFixedExpenses} user={user} />}
            {currentPage === 'debts' && <DebtManager initialDebts={debts} user={user} />}
            {currentPage === 'savings' && <SavingsGoals initialGoals={savingsGoals} user={user} monthlyIncome={salary} />}
            {currentPage === 'budgets' && (
              <BudgetManager
                expenses={expenses}
                user={user}
                salary={salary}
                fixedExpenses={fixedExpenses}
                monthExpenses={monthExpenses}
                monthLabel={monthLabel}
              />
            )}
            {currentPage === 'reports' && <MonthlyReport expenses={expenses} salary={salary} />}
            {currentPage === 'history' && <History expenses={expenses} salary={salary} />}
          </main>
        </div>

        <MobileNav currentPage={currentPage} setCurrentPage={setCurrentPage} onAdd={() => openAdd(currentPage === 'fixedExpenses' ? 'bill' : 'expense')} />

        <QuickAdd
          isOpen={addOpen}
          mode={addMode}
          setMode={setAddMode}
          onClose={closeAdd}
          expenses={expenses}
          categories={categories}
          addExpense={addExpense}
          addFixedExpense={addFixedExpense}
          addCategory={addCategory}
          deleteCategory={deleteCategory}
        />

        <Toast toast={toast} onDismiss={dismissToast} />

        <UpdatePassword isOpen={isUpdatePasswordOpen} onClose={() => setIsUpdatePasswordOpen(false)} />
      </div>
    </ThemeProvider>
  );
};

export default App;
