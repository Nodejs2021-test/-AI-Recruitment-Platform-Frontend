import type { ReactNode } from 'react';

/** One step of a vertical progress list. Put it in an ol. */
export function TimelineStep({ title, active, done, isLast, children }: { title: string; active: boolean; done: boolean; isLast?: boolean; children?: ReactNode }) {
  const dot = active ? 'border-primary bg-primary ring-4 ring-primary/15' : done ? 'border-primary bg-primary' : 'border-border bg-card';
  return (
    <li className={`relative pl-7 ${isLast ? '' : 'pb-6'}`} aria-current={active ? 'step' : undefined}>
      {!isLast && <span aria-hidden="true" className={`absolute bottom-0 left-[5px] top-4 w-px ${done ? 'bg-primary' : 'bg-border'}`} />}
      <span aria-hidden="true" className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 ${dot}`} />
      <h4 className={`text-sm font-semibold ${active || done ? 'text-foreground' : 'text-muted-foreground'}`}>{title}</h4>
      {children && <div className="mt-2 space-y-3 break-words text-sm text-muted-foreground">{children}</div>}
    </li>
  );
}
