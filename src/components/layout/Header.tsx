import type { ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { Button } from '@/components/common/Button.js';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  onOpenMenu: () => void;
}

export function Header({ title, subtitle, actions, onOpenMenu }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b bg-card px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" aria-label="Open menu" onClick={onOpenMenu}><Menu /></Button>
        <div className="min-w-0">
          {title && <h1 className="truncate text-base font-semibold">{title}</h1>}
          {subtitle && <p className="hidden truncate text-sm text-muted-foreground sm:block">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
