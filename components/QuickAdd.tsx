import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Expense, Category, DEFAULT_CATEGORIES } from '../types';
import { formatCurrency } from '../lib/utils';
import { CategoryGlyph, PlusIcon, TrashIcon, XIcon, CheckIcon } from './icons';

export type QuickAddMode = 'expense' | 'bill';

interface QuickAddProps {
  isOpen: boolean;
  mode: QuickAddMode;
  setMode: (m: QuickAddMode) => void;
  onClose: () => void;
  expenses: Expense[];
  categories: Category[];
  addExpense: (expense: Omit<Expense, 'id'>) => Promise<boolean>;
  addFixedExpense: (task: string, amount: number, paid: boolean) => Promise<boolean>;
  addCategory: (category: Category) => void;
  deleteCategory: (category: Category) => void;
}

const KEEP_OPEN_KEY = 'quickadd-keep-open';
const LAST_CAT_KEY = 'quickadd-last-category';

const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isCustom = (c: Category) => !DEFAULT_CATEGORIES.includes(c as any);

const parseAmount = (s: string) => parseFloat(s.replace(',', '.'));

export const QuickAdd: React.FC<QuickAddProps> = ({
  isOpen, mode, setMode, onClose, expenses, categories, addExpense, addFixedExpense, addCategory, deleteCategory,
}) => {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('');
  const [date, setDate] = useState(isoDay());
  const [billPaid, setBillPaid] = useState(false);
  const [keepOpen, setKeepOpen] = useState<boolean>(() => {
    try { return localStorage.getItem(KEEP_OPEN_KEY) === '1'; } catch { return false; }
  });
  const [addingCat, setAddingCat] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [managing, setManaging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addedCount, setAddedCount] = useState(0);
  const amountRef = useRef<HTMLInputElement>(null);

  // Categories most used first, so the usual ones sit under the thumb.
  const usage = useMemo(() => {
    const m: Record<string, number> = {};
    expenses.forEach(e => { m[e.category] = (m[e.category] || 0) + 1; });
    return m;
  }, [expenses]);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (usage[b] || 0) - (usage[a] || 0)),
    [categories, usage],
  );

  // Recent distinct entries — one tap refills amount, note and category.
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: Expense[] = [];
    [...expenses]
      .sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id))
      .forEach(e => {
        const k = e.description.trim().toLowerCase() + '|' + e.category;
        if (!seen.has(k) && out.length < 8) { seen.add(k); out.push(e); }
      });
    return out;
  }, [expenses]);

  const descToCategory = useMemo(() => {
    const m = new Map<string, string>();
    [...expenses].sort((a, b) => a.date.localeCompare(b.date)).forEach(e => m.set(e.description.trim().toLowerCase(), e.category));
    return m;
  }, [expenses]);

  const resetFields = (full: boolean) => {
    setAmount('');
    setDescription('');
    setBillPaid(false);
    if (full) {
      let last = '';
      try { last = localStorage.getItem(LAST_CAT_KEY) || ''; } catch { /* ignore */ }
      setCategory(categories.includes(last) ? last : (sortedCategories[0] || ''));
      setDate(isoDay());
      setAddingCat(false);
      setNewCat('');
      setManaging(false);
      setAddedCount(0);
    }
    setTimeout(() => amountRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (isOpen) resetFields(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) setTimeout(() => amountRef.current?.focus(), 60);
  }, [mode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const num = parseAmount(amount);
  const amountOk = !isNaN(num) && num > 0;
  const valid = mode === 'expense' ? amountOk && !!category : amountOk && description.trim().length > 0;

  const toggleKeepOpen = () => {
    setKeepOpen(v => {
      try { localStorage.setItem(KEEP_OPEN_KEY, v ? '0' : '1'); } catch { /* ignore */ }
      return !v;
    });
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    const value = Math.round(num * 100) / 100;
    let ok: boolean;
    if (mode === 'expense') {
      ok = await addExpense({ description: description.trim() || category, amount: value, category, date });
      if (ok) { try { localStorage.setItem(LAST_CAT_KEY, category); } catch { /* ignore */ } }
    } else {
      ok = await addFixedExpense(description.trim(), value, billPaid);
    }
    setSaving(false);
    if (!ok) return;
    if (keepOpen) { setAddedCount(c => c + 1); resetFields(false); }
    else onClose();
  };

  const pickRecent = (r: Expense) => {
    setAmount(String(r.amount));
    setDescription(r.description);
    if (categories.includes(r.category)) setCategory(r.category);
    amountRef.current?.focus();
  };

  const onDescChange = (v: string) => {
    setDescription(v);
    const guess = descToCategory.get(v.trim().toLowerCase());
    if (guess && categories.includes(guess)) setCategory(guess);
  };

  const commitNewCat = () => {
    const name = newCat.trim();
    if (name && !categories.includes(name)) addCategory(name);
    if (name) setCategory(name);
    setAddingCat(false);
    setNewCat('');
  };

  const dateChip = (label: string, value: string) => {
    const on = date === value;
    return (
      <button
        type="button"
        onClick={() => setDate(value)}
        className="h-9 px-3.5 rounded-full text-sm font-medium border transition-colors"
        style={{
          borderColor: on ? 'var(--ink)' : 'var(--line)',
          background: on ? 'var(--ink)' : 'transparent',
          color: on ? 'var(--paper)' : 'var(--muted-ink)',
        }}
      >
        {label}
      </button>
    );
  };

  const otherDate = date !== isoDay() && date !== isoDay(-1);

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={mode === 'expense' ? 'Add expense' : 'Add monthly bill'}>
      <div
        className="absolute inset-0 overlay-in"
        style={{ background: 'color-mix(in oklab, var(--ink) 38%, transparent)', backdropFilter: 'blur(3px)' }}
        onClick={onClose}
      />

      <form
        onSubmit={submit}
        className="sheet-panel relative w-full sm:max-w-[520px] max-h-[94vh] flex flex-col rounded-t-[22px] sm:rounded-[22px]"
        style={{ background: 'var(--surface)', boxShadow: '0 24px 60px -20px rgba(0,0,0,.35)' }}
      >
        {/* Grab handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full" style={{ background: 'var(--line)' }} />
        </div>

        {/* Top bar: what are we adding? */}
        <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:pt-5">
          <div className="inline-flex p-1 rounded-full" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
            {(['expense', 'bill'] as QuickAddMode[]).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="h-8 px-4 rounded-full text-sm font-semibold transition-colors"
                style={{
                  background: mode === m ? 'var(--surface)' : 'transparent',
                  color: mode === m ? 'var(--ink)' : 'var(--muted-ink)',
                  boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,.1)' : undefined,
                }}
              >
                {m === 'expense' ? 'Expense' : 'Monthly bill'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--surface-2)]"
            style={{ color: 'var(--muted-ink)' }}
            aria-label="Close"
          >
            <XIcon />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-4">
          {/* Amount — the one thing you always need */}
          <label className="block pt-6 pb-5 text-center cursor-text">
            <span className="sr-only">Amount</span>
            <div className="flex items-baseline justify-center gap-2">
              <input
                ref={amountRef}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={amount}
                onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                placeholder="0"
                size={Math.max(amount.length, 1)}
                className="num bg-transparent text-center font-bold focus:outline-none placeholder:opacity-30 min-w-[2ch] max-w-full"
                style={{ fontSize: 'clamp(3rem, 12vw, 4.25rem)', lineHeight: 1, color: 'var(--ink)' }}
              />
              <span className="display text-xl font-semibold" style={{ color: 'var(--faint)' }}>MAD</span>
            </div>
            {addedCount > 0 && (
              <p className="mt-3 text-sm font-medium" style={{ color: 'var(--accent-color)' }}>
                {addedCount} added — keep going
              </p>
            )}
          </label>

          {mode === 'expense' ? (
            <div className="space-y-5">
              {recents.length > 0 && (
                <div>
                  <p className="eyebrow mb-2">Repeat a recent one</p>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
                    {recents.map(r => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => pickRecent(r)}
                        className="flex-shrink-0 flex items-center gap-2 h-10 pl-2 pr-3.5 rounded-full border text-sm transition-colors hover:border-[var(--accent-color)]"
                        style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}
                      >
                        <span className="h-7 w-7 rounded-full flex items-center justify-center" style={{ background: 'var(--surface)', color: 'var(--muted-ink)' }}>
                          <CategoryGlyph category={r.category} size={14} />
                        </span>
                        <span className="font-medium max-w-[9rem] truncate" style={{ color: 'var(--ink)' }}>{r.description}</span>
                        <span className="num" style={{ color: 'var(--muted-ink)' }}>{formatCurrency(r.amount)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="eyebrow">Category</p>
                  {categories.some(isCustom) && (
                    <button type="button" onClick={() => setManaging(v => !v)} className="text-sm font-medium" style={{ color: 'var(--accent-color)' }}>
                      {managing ? 'Done' : 'Edit list'}
                    </button>
                  )}
                </div>

                {managing ? (
                  <div className="rounded-[var(--radius)] border divide-y" style={{ borderColor: 'var(--line)' }}>
                    {categories.filter(isCustom).map(c => (
                      <div key={c} className="flex items-center justify-between px-3 py-2">
                        <span className="text-sm" style={{ color: 'var(--ink)' }}>{c}</span>
                        <button
                          type="button"
                          onClick={() => { deleteCategory(c); if (category === c) setCategory(sortedCategories[0] || ''); }}
                          className="h-8 w-8 rounded-full flex items-center justify-center hover:text-[var(--warn-color)]"
                          style={{ color: 'var(--faint)' }}
                          aria-label={`Delete ${c}`}
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {sortedCategories.map(c => {
                      const on = category === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCategory(c)}
                          aria-pressed={on}
                          className="inline-flex items-center gap-1.5 h-9 pl-2.5 pr-3.5 rounded-full border text-sm font-medium transition-colors"
                          style={{
                            borderColor: on ? 'var(--accent-color)' : 'var(--line)',
                            background: on ? 'var(--accent-soft)' : 'transparent',
                            color: on ? 'var(--ink)' : 'var(--muted-ink)',
                          }}
                        >
                          <span style={{ color: on ? 'var(--accent-color)' : 'var(--faint)' }}><CategoryGlyph category={c} size={15} /></span>
                          {c}
                        </button>
                      );
                    })}
                    {addingCat ? (
                      <span className="inline-flex items-center h-9 rounded-full border pl-3 pr-1" style={{ borderColor: 'var(--accent-color)' }}>
                        <input
                          autoFocus
                          value={newCat}
                          onChange={e => setNewCat(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') { e.preventDefault(); commitNewCat(); }
                            if (e.key === 'Escape') { e.stopPropagation(); setAddingCat(false); }
                          }}
                          onBlur={commitNewCat}
                          placeholder="New category"
                          className="bg-transparent text-sm w-28 focus:outline-none"
                          style={{ color: 'var(--ink)' }}
                        />
                        <button type="button" onMouseDown={e => e.preventDefault()} onClick={commitNewCat} className="h-7 w-7 rounded-full flex items-center justify-center" style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }} aria-label="Save category">
                          <CheckIcon size={14} />
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingCat(true)}
                        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full border border-dashed text-sm font-medium"
                        style={{ borderColor: 'var(--faint)', color: 'var(--muted-ink)' }}
                      >
                        <PlusIcon size={14} /> New
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Note */}
              <div>
                <label htmlFor="qa-note" className="eyebrow block mb-2">Note <span style={{ color: 'var(--faint)' }}>— optional</span></label>
                <input
                  id="qa-note"
                  list="qa-past-notes"
                  value={description}
                  onChange={e => onDescChange(e.target.value)}
                  placeholder={category ? `e.g. ${category === 'Food' ? 'Groceries at Marjane' : category}` : 'What was it?'}
                  className="w-full h-11 px-3.5 rounded-[var(--radius)] border text-[15px] focus:outline-none focus:border-[var(--accent-color)]"
                  style={{ borderColor: 'var(--line)', background: 'var(--surface-2)', color: 'var(--ink)' }}
                />
                <datalist id="qa-past-notes">
                  {[...descToCategory.keys()].slice(-40).map(d => <option key={d} value={d} />)}
                </datalist>
              </div>

              {/* When */}
              <div>
                <p className="eyebrow mb-2">When</p>
                <div className="flex flex-wrap items-center gap-2">
                  {dateChip('Today', isoDay())}
                  {dateChip('Yesterday', isoDay(-1))}
                  <label
                    className="relative inline-flex items-center h-9 px-3.5 rounded-full border text-sm font-medium cursor-pointer"
                    style={{
                      borderColor: otherDate ? 'var(--ink)' : 'var(--line)',
                      background: otherDate ? 'var(--ink)' : 'transparent',
                      color: otherDate ? 'var(--paper)' : 'var(--muted-ink)',
                    }}
                  >
                    {otherDate
                      ? new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      : 'Other day'}
                    <input
                      type="date"
                      value={date}
                      max={isoDay()}
                      onChange={e => e.target.value && setDate(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      aria-label="Pick a date"
                    />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label htmlFor="qa-bill" className="eyebrow block mb-2">Bill name</label>
                <input
                  id="qa-bill"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Rent, internet, gym…"
                  className="w-full h-11 px-3.5 rounded-[var(--radius)] border text-[15px] focus:outline-none focus:border-[var(--accent-color)]"
                  style={{ borderColor: 'var(--line)', background: 'var(--surface-2)', color: 'var(--ink)' }}
                />
                <p className="text-sm mt-2" style={{ color: 'var(--muted-ink)' }}>
                  Bills repeat every month and are set aside before your spending money.
                </p>
              </div>
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input type="checkbox" checked={billPaid} onChange={e => setBillPaid(e.target.checked)} className="h-5 w-5 accent-[var(--accent-color)]" />
                <span className="text-sm" style={{ color: 'var(--ink)' }}>Already paid this month</span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-5 py-4 border-t safe-area-bottom" style={{ borderColor: 'var(--line)' }}>
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none mr-auto" style={{ color: 'var(--muted-ink)' }}>
            <span
              role="switch"
              aria-checked={keepOpen}
              tabIndex={0}
              onClick={toggleKeepOpen}
              onKeyDown={e => { if (e.key === ' ') { e.preventDefault(); toggleKeepOpen(); } }}
              className="relative inline-block h-5 w-9 rounded-full transition-colors"
              style={{ background: keepOpen ? 'var(--accent-color)' : 'var(--line)' }}
            >
              <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all" style={{ left: keepOpen ? 18 : 2 }} />
            </span>
            <span onClick={toggleKeepOpen}>Add another</span>
          </label>
          <button
            type="submit"
            disabled={!valid || saving}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[15px] font-semibold transition-all active:scale-[0.97] disabled:opacity-40"
            style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }}
          >
            {saving ? 'Saving…' : mode === 'expense'
              ? (amountOk ? `Add ${formatCurrency(num)}` : 'Add expense')
              : 'Add bill'}
            <span className="kbd hidden sm:inline-flex">↵</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default QuickAdd;
