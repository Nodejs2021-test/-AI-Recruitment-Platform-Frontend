import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, onClick, inverted = false }) => {
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div
        className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
          inverted ? 'bg-white text-slate-900' : 'bg-primary text-primary-foreground'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 7h14" />
          <path d="M5 12h9" />
          <path d="M5 17h14" />
          <circle cx="17.5" cy="12" r="2" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`text-[15px] font-semibold tracking-tight ${
            inverted ? 'text-white' : 'text-foreground'
          }`}
        >
          HireDesk
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
