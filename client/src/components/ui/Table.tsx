import { ReactNode } from 'react';

export function Table({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white"><table className="w-full text-sm">{children}</table></div>;
}
export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">{children}</thead>;
}
export function TR({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <tr onClick={onClick} className={`border-b last:border-0 ${onClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}>{children}</tr>;
}
export function TH({ children }: { children: ReactNode }) { return <th className="px-4 py-2 font-medium">{children}</th>; }
export function TD({ children }: { children: ReactNode }) { return <td className="px-4 py-3">{children}</td>; }
