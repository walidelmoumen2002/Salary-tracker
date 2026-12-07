import React, { useState } from 'react';
import { Page } from './Nav';
import { supabase } from '../lib/supabase';
import { Brand, NavList, ThemeSwitch } from './Sidebar';
import { MenuIcon, XIcon, LogoutIcon, PlusIcon } from './icons';

interface HeaderProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  /** Contextual add action for the page, if it has one. */
  action?: { label: string; onClick: () => void };
  subtitle?: string;
  email?: string;
}

const TITLES: Record<Page, string> = {
  dashboard:     'Overview',
  expenses:      'Expenses',
  history:       'Past months',
  fixedExpenses: 'Monthly bills',
  budgets:       'Budgets',
  debts:         'Debts',
  savings:       'Savings goals',
  reports:       'Reports',
};

export const Header: React.FC<HeaderProps> = ({ currentPage, setCurrentPage, action, subtitle, email }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header
        className="sticky top-0 z-20"
        style={{ background: 'color-mix(in oklab, var(--paper) 88%, transparent)', backdropFilter: 'blur(10px)' }}
      >
        <div className="flex items-center gap-3 px-5 md:px-10 h-[68px] md:h-[84px] max-w-[1240px] mx-auto">
          <button
            onClick={() => setMenuOpen(true)}
            className="md:hidden h-10 w-10 -ml-2 rounded-full flex items-center justify-center text-ink"
            aria-label="Open menu"
          >
            <MenuIcon size={22} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-[1.45rem] md:text-[1.9rem] font-bold leading-none truncate text-ink">{TITLES[currentPage]}</h1>
            {subtitle && <p className="text-sm mt-1.5 truncate hidden sm:block" style={{ color: 'var(--muted-ink)' }}>{subtitle}</p>}
          </div>

          {action && (
            <button
              onClick={action.onClick}
              className="hidden md:inline-flex items-center gap-2 h-10 pl-3.5 pr-4 rounded-full border text-sm font-semibold transition-colors hover:border-[var(--accent-color)]"
              style={{ borderColor: 'var(--line)', background: 'var(--surface)', color: 'var(--ink)' }}
            >
              <PlusIcon size={16} /> {action.label}
            </button>
          )}
          <div className="md:hidden"><ThemeSwitch compact /></div>
        </div>
      </header>

      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <div
            className="absolute inset-0 overlay-in"
            style={{ background: 'color-mix(in oklab, var(--ink) 38%, transparent)', backdropFilter: 'blur(2px)' }}
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-[284px] slide-right flex flex-col" style={{ background: 'var(--surface)' }}>
            <div className="h-[68px] flex items-center justify-between px-5">
              <Brand />
              <button onClick={() => setMenuOpen(false)} className="h-9 w-9 rounded-full flex items-center justify-center" style={{ color: 'var(--muted-ink)' }} aria-label="Close menu">
                <XIcon />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pt-2">
              <NavList currentPage={currentPage} onPick={p => { setCurrentPage(p); setMenuOpen(false); }} />
            </div>
            <div className="px-3 py-4 border-t space-y-0.5 safe-area-bottom" style={{ borderColor: 'var(--line)' }}>
              {email && <p className="px-3 pb-2 text-xs truncate" style={{ color: 'var(--faint)' }}>{email}</p>}
              <ThemeSwitch />
              <button
                onClick={() => supabase.auth.signOut()}
                className="w-full flex items-center gap-3 h-10 px-3 rounded-[12px] text-[0.94rem] font-medium"
                style={{ color: 'var(--muted-ink)' }}
              >
                <LogoutIcon size={18} /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
