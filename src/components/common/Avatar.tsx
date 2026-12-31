import { cn } from '@/utils/helpers.js';

/** The initials of a person in a circle. The name itself is shown beside it. */
export function Avatar({ name, className }: { name?: string; className?: string }) {
  const initials = (name || 'U').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return <span aria-hidden="true" className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold', className)}>{initials}</span>;
}
