import { ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

interface MenuProps {
  label: string;
  trigger: (props: { open: boolean }) => ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  triggerClassName?: string;
}

export function Menu({ label, trigger, children, align = 'right', triggerClassName }: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className={cn('inline-flex items-center gap-2 rounded-lg transition-colors hover:bg-slate-100', triggerClassName)}
        onClick={() => setOpen((o) => !o)}
      >
        {trigger({ open })}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 mt-2 min-w-[12rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onSelect }: { icon?: ReactNode; children: ReactNode; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-slate-400"
    >
      {icon}
      {children}
    </button>
  );
}
