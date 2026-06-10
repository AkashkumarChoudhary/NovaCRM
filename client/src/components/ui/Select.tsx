import { ReactNode, SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className, id, children, ...rest }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          className={cn(
            'h-9 w-full appearance-none rounded-lg border bg-white pl-3 pr-9 text-sm shadow-sm transition-colors focus:border-brand-500',
            error ? 'border-red-400' : 'border-slate-300',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  ),
);
Select.displayName = 'Select';
