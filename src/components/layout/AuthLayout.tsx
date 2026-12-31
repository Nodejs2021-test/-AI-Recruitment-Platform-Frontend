import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo.js';

const POINTS = [
  'One profile and CV for every application',
  'Assessments based on the skills each candidate rates',
  'Interviews, notes and decisions in one place',
];

interface AuthLayoutProps {
  title?: string;
  description?: string;
  showBackToLogin?: boolean;
  /** Shown below the form, such as a link to the other page. */
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ title, description, showBackToLogin, footer, children }: AuthLayoutProps) {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen bg-background">
      <main className="flex w-full shrink-0 flex-col justify-center border-r bg-card px-6 py-10 sm:px-10 md:w-1/2 lg:w-[480px] lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8"><BrandLogo onClick={() => navigate('/')} /></div>
          {showBackToLogin && (
            <button type="button" onClick={() => navigate('/login')} className="mb-4 flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to login
            </button>
          )}
          {title && <h1 className="text-2xl font-semibold">{title}</h1>}
          {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
          <div className="mt-6">{children}</div>
          {footer && <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </main>
      <aside className="hidden flex-1 items-center justify-center p-12 md:flex">
        <div className="max-w-md">
          <p className="text-3xl font-semibold leading-tight">Hiring, from application to offer.</p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">Candidates apply, take a short assessment and book their interview. Recruiters follow every step.</p>
          <ul className="mt-8 space-y-3 text-sm">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5"><Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />{point}</li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
