import type { ReactNode } from 'react';
import { InvoiceStatus } from '../lib/status';

interface StatusBadgeProps {
  status: string;
  children?: ReactNode;
}

const badgeClasses: Record<string, string> = {
  [InvoiceStatus.PENDING]: 'bg-slate-100 text-slate-700 border-slate-200',
  [InvoiceStatus.PROCESSING]: 'bg-amber-100 text-amber-800 border-amber-200',
  [InvoiceStatus.NEEDS_REVIEW]: 'bg-amber-100 text-amber-800 border-amber-200',
  [InvoiceStatus.FAILED]: 'bg-rose-100 text-rose-700 border-rose-200',
  [InvoiceStatus.COMPLETED]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  [InvoiceStatus.APPROVED]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function StatusBadge({ status, children }: StatusBadgeProps) {
  const normalized = (status ?? InvoiceStatus.PENDING).toLowerCase();
  const classes = badgeClasses[normalized] ?? 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}>
      {children ?? normalized}
    </span>
  );
}
