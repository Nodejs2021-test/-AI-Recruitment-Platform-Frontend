import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo.js';

interface AuthLayoutProps {
  children: React.ReactNode;
  marketingTitle: React.ReactNode;
  marketingDesc: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, marketingTitle, marketingDesc }) => {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Side: Auth Form */}
      <div className="w-full md:w-5/12 lg:w-[440px] flex flex-col justify-center px-6 sm:px-10 py-10 bg-card border-b md:border-b-0 md:border-r z-10 relative shrink-0">
        {children}
      </div>

      {/* Right Side: Enterprise Panel */}
      <div className="hidden md:flex flex-1 flex-col justify-between p-12 lg:p-16 relative overflow-hidden bg-slate-950 text-slate-100">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10">
          <BrandLogo inverted />
        </div>

        <div className="relative z-10 max-w-lg">
          <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight mb-4 leading-tight text-white">
            {marketingTitle}
          </h2>
          <p className="text-base text-slate-400 leading-relaxed mb-8">
            {marketingDesc}
          </p>

          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              Structured resume screening and skill-gap insights
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              Adaptive technical assessments with detailed reports
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              End-to-end scheduling, interviews, and hiring audit trail
            </li>
          </ul>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          Enterprise Talent Acquisition Workspace
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
