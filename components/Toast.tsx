import React, { useEffect } from 'react';
import { CheckIcon, UndoIcon } from './icons';

export interface ToastData {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

/** One toast at a time, bottom-centre, above the mobile nav. */
export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, toast.onAction ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 md:bottom-8 z-[120] flex justify-center px-4 pointer-events-none" aria-live="polite">
      <div
        key={toast.id}
        className="pop-in pointer-events-auto flex items-center gap-3 pl-3 pr-2 py-2 shadow-lg"
        style={{ background: 'var(--ink)', color: 'var(--paper)', borderRadius: 999 }}
      >
        <span className="h-6 w-6 rounded-full flex items-center justify-center" style={{ background: 'var(--accent-color)', color: 'var(--accent-ink)' }}>
          <CheckIcon size={14} />
        </span>
        <span className="text-sm font-medium pr-1">{toast.message}</span>
        {toast.onAction && (
          <button
            onClick={() => { toast.onAction?.(); onDismiss(); }}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-semibold rounded-full transition-colors"
            style={{ background: 'color-mix(in oklab, var(--paper) 14%, transparent)' }}
          >
            <UndoIcon size={14} /> {toast.actionLabel || 'Undo'}
          </button>
        )}
      </div>
    </div>
  );
};
