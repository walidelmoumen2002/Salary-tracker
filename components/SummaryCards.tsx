import React, { useState } from 'react';
import { formatCurrency } from '../lib/utils';
import { PencilIcon, PlusIcon, CheckIcon, XIcon } from './icons';

interface MonthHeroProps {
  salary: number;
  setSalary?: (s: number) => void;
  /** Sum of the monthly bills. */
  billsTotal: number;
  /** Logged spending this month (bills excluded). */
  spent: number;
  monthLabel: string;
  resetsOn: string;
  /** Days left in the month, today included. */
  daysLeft: number;
  onAdd: () => void;
}

/**
 * The one loud element on the page: what is left of this month's salary once
 * bills and logged spending are taken out, and what that means per day.
 */
export const SummaryCards: React.FC<MonthHeroProps> = ({
  salary, setSalary, billsTotal, spent, monthLabel, resetsOn, daysLeft, onAdd,
}) => {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState(String(salary));

  const left = salary - billsTotal - spent;
  const over = left < 0;
  const perDay = daysLeft > 0 ? Math.floor(Math.max(left, 0) / daysLeft) : 0;

  const base = Math.max(salary, billsTotal + spent) || 1;
  const seg = (v: number) => `${Math.max((v / base) * 100, 0)}%`;

  const save = () => {
    const v = parseFloat(input.replace(',', '.'));
    if (!isNaN(v) && v >= 0 && setSalary) setSalary(v);
    setEditing(false);
  };

  return (
    <section
      className="relative overflow-hidden rounded-[26px] p-6 sm:p-8"
      style={{ background: 'var(--hero)', color: 'var(--hero-ink)' }}
      aria-label={`${monthLabel} summary`}
    >
      <div className="grid gap-8 xl:grid-cols-[1.4fr_1fr] xl:gap-12 items-end">
        {/* Left: the number */}
        <div>
          <p className="text-[0.95rem]" style={{ color: 'var(--hero-muted)' }}>
            {over ? `Over budget for ${monthLabel}` : `Left to spend in ${monthLabel}`}
          </p>
          <p
            className="num font-bold mt-2 leading-[0.95]"
            style={{ fontSize: 'clamp(2.75rem, 8vw, 4.75rem)', color: over ? '#FFB59A' : 'var(--hero-ink)' }}
          >
            {formatCurrency(Math.abs(left))}
          </p>
          <p className="mt-4 text-[1rem] max-w-[34ch]" style={{ color: 'var(--hero-muted)' }}>
            {over
              ? <>Spending has passed your salary. It resets on {resetsOn}.</>
              : <>That's about <strong className="font-semibold" style={{ color: 'var(--hero-ink)' }}>{formatCurrency(perDay)} a day</strong> for the next {daysLeft} {daysLeft === 1 ? 'day' : 'days'}.</>}
          </p>

          {/* Envelope bar */}
          <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,.08)' }} role="img"
            aria-label={`Bills ${formatCurrency(billsTotal)}, spent ${formatCurrency(spent)}, left ${formatCurrency(Math.max(left, 0))}`}>
            <span style={{ width: seg(billsTotal), background: 'rgba(255,255,255,.38)' }} />
            <span style={{ width: seg(spent), background: over ? '#FF8F6B' : '#7FD6B6' }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm" style={{ color: 'var(--hero-muted)' }}>
            <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: 'rgba(255,255,255,.5)' }} />Bills</span>
            <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: over ? '#FF8F6B' : '#7FD6B6' }} />Spent</span>
            <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: 'rgba(255,255,255,.14)' }} />Left</span>
          </div>
        </div>

        {/* Right: the arithmetic, plus the action */}
        <div>
          <dl className="divide-y" style={{ borderColor: 'rgba(255,255,255,.1)' }}>
            <div className="flex items-center justify-between py-3" style={{ borderColor: 'rgba(255,255,255,.1)' }}>
              <dt style={{ color: 'var(--hero-muted)' }}>Salary</dt>
              <dd className="flex items-center gap-2">
                {editing ? (
                  <span className="flex items-center gap-1">
                    <input
                      autoFocus
                      inputMode="decimal"
                      value={input}
                      onChange={e => setInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                      onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
                      className="num w-28 h-9 px-3 rounded-[10px] text-right bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/40"
                      aria-label="Monthly salary"
                    />
                    <button onClick={save} className="h-9 w-9 rounded-full flex items-center justify-center bg-white/15" aria-label="Save salary"><CheckIcon size={16} /></button>
                    <button onClick={() => setEditing(false)} className="h-9 w-9 rounded-full flex items-center justify-center" aria-label="Cancel"><XIcon size={16} /></button>
                  </span>
                ) : (
                  <>
                    <span className="num font-semibold text-lg">{formatCurrency(salary)}</span>
                    {setSalary && (
                      <button
                        onClick={() => { setInput(String(salary)); setEditing(true); }}
                        className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-white/10"
                        style={{ color: 'var(--hero-muted)' }}
                        aria-label="Edit salary"
                      >
                        <PencilIcon size={14} />
                      </button>
                    )}
                  </>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3" style={{ borderColor: 'rgba(255,255,255,.1)' }}>
              <dt style={{ color: 'var(--hero-muted)' }}>Monthly bills</dt>
              <dd className="num font-semibold text-lg">− {formatCurrency(billsTotal)}</dd>
            </div>
            <div className="flex items-center justify-between py-3" style={{ borderColor: 'rgba(255,255,255,.1)' }}>
              <dt style={{ color: 'var(--hero-muted)' }}>Spent so far</dt>
              <dd className="num font-semibold text-lg">− {formatCurrency(spent)}</dd>
            </div>
          </dl>

          <button
            onClick={onAdd}
            className="mt-5 w-full hidden md:inline-flex items-center justify-center gap-2 h-12 rounded-full font-semibold transition-transform active:scale-[0.98]"
            style={{ background: '#7FD6B6', color: '#0E2A21' }}
          >
            <PlusIcon size={18} /> Add an expense
          </button>
        </div>
      </div>
    </section>
  );
};

export default SummaryCards;
