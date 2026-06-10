import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, label = 'items' }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex items-center justify-between text-sm text-slate-500">
      <span>{from}–{to} of {total.toLocaleString()} {label}</span>
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="sm" aria-label="Previous page" disabled={page <= 1}
          onClick={() => onPageChange(page - 1)} icon={<ChevronLeft />} />
        <span className="px-2 tabular-nums">{page} / {totalPages}</span>
        <Button variant="secondary" size="sm" aria-label="Next page" disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)} icon={<ChevronRight />} />
      </div>
    </div>
  );
}
