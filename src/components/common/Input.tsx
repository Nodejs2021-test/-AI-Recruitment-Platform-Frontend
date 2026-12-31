import type { ComponentProps, ReactNode } from 'react';
import { Label } from './Label.js';
import { cn } from '@/utils/helpers.js';

const FIELD = 'w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-50';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(FIELD, 'flex h-10', className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(FIELD, 'block min-h-24 resize-y leading-relaxed', className)} {...props} />;
}

interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  /** Shown opposite the label, such as a link. */
  action?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** A labelled form control with optional help and error text below it. */
export function Field({ label, htmlFor, hint, action, error, className, children }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {action ? <div className="flex items-center justify-between gap-2"><Label htmlFor={htmlFor}>{label}</Label>{action}</div> : <Label htmlFor={htmlFor}>{label}</Label>}
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
