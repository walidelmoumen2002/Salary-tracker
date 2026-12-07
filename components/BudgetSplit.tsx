import React, { useMemo } from 'react';
import { Expense, FixedExpense } from '../types';
import { formatCurrency } from '../lib/utils';

interface BudgetSplitProps {
  salary: number;
  fixedExpenses: FixedExpense[];
  /** Expenses logged for the month being reported on. */
  monthExpenses: Expense[];
  monthLabel?: string;
  /** Dashboard version: bar + legend only, no guideline row or detail. */
  compact?: boolean;
}

export interface Slice {
  key: 'fixed' | 'personal' | 'savings';
  label: string;
  caption: string;
  amount: number;
  /** Share of income. */
  pct: number;
  /** Width in the stacked bar — differs from pct once income is overspent. */
  width: number;
  color: string;
  /** Share of income this bucket is commonly advised to take (50/30/20). */
  guideline: number;
}

/**
 * Splits income three ways: bills that repeat every month, personal spending
 * logged this month, and whatever survives — the épargne.
 */
export function useBudgetSplit(salary: number, fixedExpenses: FixedExpense[], monthExpenses: Expense[]) {
  return useMemo(() => {
    const fixed = fixedExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const fixedPaid = fixedExpenses.filter(e => e.is_completed).reduce((s, e) => s + (e.amount || 0), 0);
    const personal = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const committed = fixed + personal;
    const savings = salary - committed;
    const overspent = savings < 0;

    // When income is blown through, the bar shows shares of what was actually
    // spent so it still fills; otherwise shares of income.
    const barBase = (overspent ? committed : salary) || 1;
    const pctOf = (v: number) => (salary > 0 ? (v / salary) * 100 : 0);

    const slices: Slice[] = [
      {
        key: 'fixed',
        label: 'Fixed expenses',
        caption: 'Rent, bills, subscriptions',
        amount: fixed,
        pct: pctOf(fixed),
        width: (fixed / barBase) * 100,
        color: 'var(--ink)',
        guideline: 50,
      },
      {
        key: 'personal',
        label: 'Personal expenses',
        caption: 'Everything you logged this month',
        amount: personal,
        pct: pctOf(personal),
        width: (personal / barBase) * 100,
        color: 'var(--warn-color)',
        guideline: 30,
      },
      {
        key: 'savings',
        label: 'Épargne',
        caption: overspent ? 'Nothing left to put aside' : 'Left after bills and spending',
        amount: savings,
        pct: pctOf(savings),
        width: overspent ? 0 : (savings / barBase) * 100,
        color: 'var(--accent-color)',
        guideline: 20,
      },
    ];

    return { fixed, fixedPaid, fixedPending: fixed - fixedPaid, personal, committed, savings, overspent, slices };
  }, [salary, fixedExpenses, monthExpenses]);
}

const StackedBar: React.FC<{ slices: Slice[]; overspent: boolean; height?: string }> = ({ slices, overspent, height = '0.75rem' }) => (
  <div
    className="flex w-full bg-paper border overflow-hidden"
    style={{ height, borderColor: 'var(--line)', borderRadius: 'var(--radius)' }}
  >
    {slices.map(s => (
      s.width > 0 && (
        <div
          key={s.key}
          title={`${s.label} — ${s.pct.toFixed(0)}%`}
          style={{
            width: s.width + '%',
            background: s.color,
            // Savings is the one bucket you want to grow: keep it lighter.
            opacity: s.key === 'savings' ? 1 : 0.9,
            transition: 'width .3s ease',
          }}
        />
      )
    ))}
    {overspent && (
      <div className="flex-1" style={{ background: 'var(--warn-color)', opacity: 0.35 }} />
    )}
  </div>
);

export const BudgetSplit: React.FC<BudgetSplitProps> = ({ salary, fixedExpenses, monthExpenses, monthLabel, compact }) => {
  const split = useBudgetSplit(salary, fixedExpenses, monthExpenses);
  const { slices, overspent, savings, committed, fixedPaid, fixedPending } = split;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Budget split{monthLabel && !compact ? ` · ${monthLabel}` : ''}</p>
          <p className="text-base font-bold mt-1 text-ink">Where your income goes</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="num text-lg font-bold leading-none text-ink">{formatCurrency(salary)}</p>
          <p className="font-mono text-[0.7rem] text-muted-foreground mt-1">income</p>
        </div>
      </div>

      <StackedBar slices={slices} overspent={overspent} height={compact ? '0.75rem' : '1rem'} />

      {/* Legend */}
      <div className={compact ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-3'}>
        {slices.map(s => {
          const negative = s.amount < 0;
          const delta = s.pct - s.guideline;
          return (
            <div
              key={s.key}
              className={compact ? '' : 'border p-4'}
              style={compact ? undefined : { borderColor: 'var(--line)', borderRadius: 'var(--radius)' }}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 flex-shrink-0" style={{ background: s.color, borderRadius: 'var(--radius)' }} />
                <span className="text-sm font-medium text-ink flex-1 truncate">{s.label}</span>
                <span className="num text-sm font-bold" style={{ color: negative ? 'var(--warn-color)' : 'var(--ink)' }}>
                  {Math.max(s.pct, 0).toFixed(0)}%
                </span>
              </div>

              <div className={compact ? 'flex items-baseline justify-between mt-1 pl-4.5' : 'mt-2'} style={compact ? { paddingLeft: '1.125rem' } : undefined}>
                <span className="num text-sm font-semibold" style={{ color: negative ? 'var(--warn-color)' : 'var(--ink)' }}>
                  {negative ? `−${formatCurrency(Math.abs(s.amount))}` : formatCurrency(s.amount)}
                </span>
                {!compact && (
                  <p className="font-mono text-[0.7rem] text-muted-foreground mt-1">{s.caption}</p>
                )}
              </div>

              {!compact && (
                <p className="font-mono text-[0.68rem] mt-2 pt-2 border-t" style={{ borderColor: 'color-mix(in oklab, var(--line) 70%, transparent)', color: 'var(--faint)' }}>
                  guideline {s.guideline}% ·{' '}
                  <span style={{ color: Math.abs(delta) <= 5 ? 'var(--accent-color)' : 'var(--warn-color)' }}>
                    {delta > 0 ? '+' : ''}{delta.toFixed(0)} pts
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Footnotes */}
      {compact ? (
        <p className="font-mono text-[0.7rem] text-muted-foreground pt-1">
          {overspent
            ? `${formatCurrency(Math.abs(savings))} over your income`
            : `${formatCurrency(committed)} committed · ${formatCurrency(savings)} to keep`}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            {formatCurrency(fixedPaid)} of your bills paid
            {fixedPending > 0 && ` · ${formatCurrency(fixedPending)} still due`}
          </span>
          <span className="font-mono text-[0.7rem]" style={{ color: overspent ? 'var(--warn-color)' : 'var(--accent-color)' }}>
            {overspent
              ? `Over income by ${formatCurrency(Math.abs(savings))}`
              : `On track to keep ${formatCurrency(savings)}`}
          </span>
        </div>
      )}
    </div>
  );
};

export default BudgetSplit;
