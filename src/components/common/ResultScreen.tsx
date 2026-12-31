import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/common/Card.js';

interface ResultScreenProps {
  variant?: 'success' | 'warning';
  title: string;
  children: ReactNode;
  action: ReactNode;
}

/** A full page that states how something ended. */
export function ResultScreen({ variant = 'success', title, children, action }: ResultScreenProps) {
  const Icon = variant === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-xl space-y-5 p-6 text-center sm:p-10">
        <Icon aria-hidden="true" className={`mx-auto h-10 w-10 ${variant === 'success' ? 'text-emerald-600' : 'text-amber-600'}`} />
        <h1 className="text-xl font-semibold">{title}</h1>
        <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">{children}</div>
        {action}
      </Card>
    </main>
  );
}
