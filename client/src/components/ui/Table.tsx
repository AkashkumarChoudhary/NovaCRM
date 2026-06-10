import { ReactNode } from 'react';

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}
export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-slate-200 bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500">{children}</thead>;
}
export function TR({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <tr onClick={onClick}
      className={`border-b border-slate-100 transition-colors last:border-0 ${onClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}>
      {children}
    </tr>
  );
}
export function TH({ children }: { children: ReactNode }) { return <th className="px-4 py-2.5 font-medium">{children}</th>; }
export function TD({ children, colSpan }: { children: ReactNode; colSpan?: number }) {
  return <td colSpan={colSpan} className="px-4 py-3">{children}</td>;
}
