import type { ReactNode } from 'react';

type BadgeTone = 'teal' | 'slate' | 'amber' | 'emerald';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  teal: 'bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/15',
  amber: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20',
  emerald: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
};

export function Badge({ children, tone = 'teal', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
