import React from 'react';
import { cn, statusColors } from '../../lib/utils';

export default function Badge({ children, variant = 'default', color, className }) {
  const base = 'badge border';
  const variants = {
    default: 'bg-slate-100 text-slate-600 border-slate-200',
    primary: 'bg-primary-50 text-primary-700 border-primary-200',
    success: 'bg-green-50 text-green-700 border-green-200',
    warning: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    danger: 'bg-red-50 text-red-600 border-red-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    ...statusColors,
  };

  const style = color ? { backgroundColor: color + '20', color, borderColor: color + '40' } : undefined;

  return (
    <span className={cn(base, variants[variant] || variants.default, className)} style={style}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    sourcing: { label: 'Sourcing', variant: 'info' },
    sampling: { label: 'Sampling', variant: 'warning' },
    active: { label: 'Active', variant: 'success' },
    inactive: { label: 'Inactive', variant: 'default' },
    discontinued: { label: 'Discontinued', variant: 'danger' },
    blacklisted: { label: 'Blacklisted', variant: 'danger' },
  };
  const cfg = map[status] || { label: status, variant: 'default' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
