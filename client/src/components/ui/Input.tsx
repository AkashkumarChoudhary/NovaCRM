import { InputHTMLAttributes, ReactNode, forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, id, ...rest }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = error ? `${fieldId}-error` : undefined;
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{label}</label>}
        <div className="relative">
          {icon && (
            <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 [&_svg]:h-4 [&_svg]:w-4">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={fieldId}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            className={cn(
              'h-9 w-full rounded-lg border bg-white px-3 text-sm shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500',
              icon ? 'pl-9' : undefined,
              error ? 'border-red-400' : 'border-slate-300',
              className,
            )}
            {...rest}
          />
        </div>
        {error && <span id={errorId} className="text-xs text-red-600">{error}</span>}
      </div>
    );
  },
);
Input.displayName = 'Input';
