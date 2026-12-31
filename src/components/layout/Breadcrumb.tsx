import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  current?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  showHome?: boolean;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, showHome = true }) => {
  const navigate = useNavigate();
  const normalizedItems: BreadcrumbItem[] = showHome
    ? [{ label: 'Workspace', href: '/' }, ...items]
    : items;

  return (
    <nav aria-label="Breadcrumb" className="mb-4 min-w-0">
      <ol className="flex items-center gap-1.5 text-xs text-muted-foreground overflow-hidden">
        {normalizedItems.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5 min-w-0">
            {index > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-muted-foreground/60" />}
            {item.current || index === normalizedItems.length - 1 ? (
              <span className="font-medium text-foreground truncate" aria-current="page">
                {index === 0 && showHome ? <Home className="w-3.5 h-3.5 inline mr-1" /> : null}
                {item.label}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (item.onClick) item.onClick();
                  else if (item.href) navigate(item.href);
                }}
                className="truncate hover:text-foreground transition-colors"
              >
                {index === 0 && showHome ? <Home className="w-3.5 h-3.5 inline mr-1" /> : null}
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};
