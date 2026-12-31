import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { APPLICATION_STATUSES, INTERVIEW_STATUSES } from '@/utils/constants.js';
import { cn } from '@/utils/helpers.js';

const badgeVariants = cva('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      default: 'border-transparent bg-primary text-primary-foreground',
      secondary: 'border-transparent bg-secondary text-secondary-foreground',
      outline: 'bg-card text-foreground',
      neutral: 'border-border bg-muted text-muted-foreground',
      info: 'border-blue-200 bg-blue-50 text-blue-700',
      success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      warning: 'border-amber-200 bg-amber-50 text-amber-800',
      danger: 'border-red-200 bg-red-50 text-red-700',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUSES = { application: APPLICATION_STATUSES, interview: INTERVIEW_STATUSES };

/** Shows an application or interview status with the same wording and colour everywhere. Other text can replace the wording. */
export function StatusBadge({ status, type = 'application', text, className }: { status: string; type?: keyof typeof STATUSES; text?: string; className?: string }) {
  const known = STATUSES[type][status];
  return (
    <Badge variant={known?.tone ?? 'neutral'} className={cn('shrink-0', className)}>
      {text ?? known?.label ?? status.replace(/_/g, ' ')}
    </Badge>
  );
}
