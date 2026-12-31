interface BrandLogoProps {
  compact?: boolean;
  onClick?: () => void;
}

export function BrandLogo({ compact = false, onClick }: BrandLogoProps) {
  const logo = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 7h14M5 12h9M5 17h14" />
          <circle cx="17.5" cy="12" r="2" fill="currentColor" stroke="none" />
        </svg>
      </span>
      {!compact && <span className="text-base font-semibold text-foreground">HireDesk</span>}
    </>
  );
  const className = 'inline-flex select-none items-center gap-2.5';
  return onClick
    ? <button type="button" aria-label="HireDesk home" onClick={onClick} className={`${className} rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>{logo}</button>
    : <div className={className}>{logo}</div>;
}
