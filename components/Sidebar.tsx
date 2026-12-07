import React from 'react';
import { Page } from './Nav';
import { supabase } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import {
  HomeIcon, ListIcon, HistoryIcon, RepeatIcon, PieIcon, CardIcon, PiggyIcon, BarsIcon,
  PlusIcon, SunIcon, MoonIcon, LogoutIcon, WalletIcon,
} from './icons';

export const NAV_GROUPS: { label: string; items: { page: Page; label: string; Icon: React.FC<any> }[] }[] = [
  {
    label: 'This month',
    items: [
      { page: 'dashboard',     label: 'Overview',      Icon: HomeIcon },
      { page: 'expenses',      label: 'Expenses',      Icon: ListIcon },
      { page: 'fixedExpenses', label: 'Monthly bills', Icon: RepeatIcon },
      { page: 'budgets',       label: 'Budgets',       Icon: PieIcon },
    ],
  },
  {
    label: 'Longer term',
    items: [
      { page: 'savings', label: 'Savings goals', Icon: PiggyIcon },
      { page: 'debts',   label: 'Debts',         Icon: CardIcon },
      { page: 'history', label: 'Past months',   Icon: HistoryIcon },
      { page: 'reports', label: 'Reports',       Icon: BarsIcon },
    ],
  },
];

interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  onAdd: () => void;
  email?: string;
}

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-9 w-9 rounded-[11px] flex items-center justify-center" style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }}>
        <WalletIcon size={18} />
      </div>
      <p className="display font-bold text-[1.05rem] text-ink">Salary Tracker</p>
    </div>
  );
}

export function NavList({ currentPage, onPick }: { currentPage: Page; onPick: (p: Page) => void }) {
  return (
    <nav className="space-y-6">
      {NAV_GROUPS.map(g => (
        <div key={g.label}>
          <p className="px-3 pb-1.5 text-xs font-medium" style={{ color: 'var(--faint)' }}>{g.label}</p>
          <div className="space-y-0.5">
            {g.items.map(({ page, label, Icon }) => {
              const active = currentPage === page;
              return (
                <button
                  key={page}
                  onClick={() => onPick(page)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 h-10 px-3 rounded-[12px] text-[0.94rem] font-medium transition-colors ${active ? '' : 'hover:bg-[var(--surface-2)]'}`}
                  style={{
                    background: active ? 'var(--accent-soft)' : undefined,
                    color: active ? 'var(--ink)' : 'var(--muted-ink)',
                  }}
                >
                  <span style={{ color: active ? 'var(--accent-color)' : 'var(--faint)' }}><Icon size={18} /></span>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={`flex items-center gap-3 rounded-[12px] text-[0.94rem] font-medium transition-colors hover:bg-[var(--surface-2)] ${compact ? 'h-9 w-9 justify-center' : 'w-full h-10 px-3'}`}
      style={{ color: 'var(--muted-ink)' }}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      {!compact && (dark ? 'Light theme' : 'Dark theme')}
    </button>
  );
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, setCurrentPage, onAdd, email }) => {
  return (
    <aside className="hidden md:flex flex-col w-[256px] flex-shrink-0 h-screen sticky top-0 border-r" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
      <div className="px-5 pt-6 pb-5">
        <Brand />
      </div>

      <div className="px-4 pb-6">
        <button
          onClick={onAdd}
          className="w-full flex items-center gap-2.5 h-11 pl-3.5 pr-3 rounded-full text-[0.95rem] font-semibold transition-transform active:scale-[0.98]"
          style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }}
        >
          <PlusIcon size={18} />
          New expense
          <span className="kbd ml-auto">N</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3">
        <NavList currentPage={currentPage} onPick={setCurrentPage} />
      </div>

      <div className="px-3 py-4 border-t space-y-0.5" style={{ borderColor: 'var(--line)' }}>
        {email && <p className="px-3 pb-2 text-xs truncate" style={{ color: 'var(--faint)' }}>{email}</p>}
        <ThemeSwitch />
        <button
          onClick={() => supabase.auth.signOut()}
          className="w-full flex items-center gap-3 h-10 px-3 rounded-[12px] text-[0.94rem] font-medium transition-colors hover:bg-[var(--warn-soft)] hover:text-[var(--warn-color)]"
          style={{ color: 'var(--muted-ink)' }}
        >
          <LogoutIcon size={18} /> Sign out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
