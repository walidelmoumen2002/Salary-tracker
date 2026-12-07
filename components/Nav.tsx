import React from 'react';
import { HomeIcon, ListIcon, RepeatIcon, PieIcon, PlusIcon } from './icons';

export type Page = 'dashboard' | 'expenses' | 'history' | 'fixedExpenses' | 'debts' | 'savings' | 'budgets' | 'reports';

interface NavProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  onAdd?: () => void;
}

const PRIMARY_NAV = [
  { page: 'dashboard'     as Page, label: 'Overview', Icon: HomeIcon },
  { page: 'expenses'      as Page, label: 'Expenses', Icon: ListIcon },
  // centre: add button
  { page: 'fixedExpenses' as Page, label: 'Bills',    Icon: RepeatIcon },
  { page: 'budgets'       as Page, label: 'Budgets',  Icon: PieIcon },
];

export const MobileNav: React.FC<NavProps> = ({ currentPage, setCurrentPage, onAdd }) => {
  const btn = ({ page, label, Icon }: typeof PRIMARY_NAV[number]) => {
    const active = currentPage === page;
    return (
      <button
        key={page}
        onClick={() => setCurrentPage(page)}
        aria-current={active ? 'page' : undefined}
        className="flex flex-col items-center justify-center gap-1 h-full"
        style={{ color: active ? 'var(--accent-color)' : 'var(--faint)' }}
      >
        <Icon size={21} />
        <span className="text-[0.68rem] font-semibold">{label}</span>
      </button>
    );
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t safe-area-bottom"
      style={{ background: 'color-mix(in oklab, var(--surface) 92%, transparent)', backdropFilter: 'blur(12px)', borderColor: 'var(--line)' }}
    >
      <div className="grid grid-cols-5 items-center h-[64px]">
        {PRIMARY_NAV.slice(0, 2).map(btn)}
        <div className="flex justify-center">
          <button
            onClick={onAdd}
            className="h-14 w-14 -mt-7 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95"
            style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)', boxShadow: '0 10px 24px -8px color-mix(in oklab, var(--accent-color) 70%, transparent), 0 0 0 5px var(--paper)' }}
            aria-label="Add expense"
          >
            <PlusIcon size={24} />
          </button>
        </div>
        {PRIMARY_NAV.slice(2).map(btn)}
      </div>
    </nav>
  );
};

export const Nav: React.FC<NavProps> = () => null;
