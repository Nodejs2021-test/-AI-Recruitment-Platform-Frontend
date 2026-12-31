import type { HTMLAttributes, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, Info, Loader2, RotateCcw } from 'lucide-react';
import { Button } from './Button.js';
import { cn } from '@/utils/helpers.js';

const alertVariants = cva('flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0', {
  variants: {
    variant: {
      default: 'bg-card text-foreground [&>svg]:text-muted-foreground',
      info: 'border-blue-200 bg-blue-50 text-blue-900 [&>svg]:text-blue-700',
      success: 'border-emerald-200 bg-emerald-50 text-emerald-900 [&>svg]:text-emerald-700',
      warning: 'border-amber-200 bg-amber-50 text-amber-900 [&>svg]:text-amber-700',
      destructive: 'border-red-200 bg-red-50 text-red-900 [&>svg]:text-red-700',
    },
  },
  defaultVariants: { variant: 'default' },
});

const ICONS = { default: Info, info: Info, success: CheckCircle2, warning: AlertCircle, destructive: AlertCircle };

interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>, VariantProps<typeof alertVariants> {
  title?: ReactNode;
  /** Shows a spinner instead of the icon, for work that is still running. */
  busy?: boolean;
}

/** A message inside the page. The icon follows from the variant. */
export function Alert({ className, variant, title, busy, children, ...props }: AlertProps) {
  const Icon = busy ? Loader2 : ICONS[variant ?? 'default'];
  return (
    <div role={variant === 'destructive' ? 'alert' : 'status'} className={cn(alertVariants({ variant }), className)} {...props}>
      <Icon aria-hidden="true" className={busy ? 'animate-spin' : undefined} />
      <div className="min-w-0 flex-1 space-y-1 break-words leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

interface RetryAlertProps {
  title?: ReactNode;
  children?: ReactNode;
  onRetry: () => void;
  isRetrying?: boolean;
  retryLabel?: string;
  className?: string;
}

/** Says what went wrong and lets the user try it again. */
export function RetryAlert({ title, children, onRetry, isRetrying, retryLabel = 'Try again', className }: RetryAlertProps) {
  return (
    <Alert variant="destructive" title={title} className={className}>
      {children && <div>{children}</div>}
      <Button type="button" variant="outline" size="sm" className="mt-2 text-foreground" onClick={onRetry} isLoading={isRetrying}>
        {!isRetrying && <RotateCcw />} {retryLabel}
      </Button>
    </Alert>
  );
}
