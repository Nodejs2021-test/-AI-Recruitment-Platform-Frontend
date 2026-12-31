import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar.js';
import { Button } from '@/components/common/Button.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { BrandLogo } from './BrandLogo.js';

export interface NavItem {
  key: string;
  label: string;
  icon: ReactNode;
  badge?: string | number;
  onClick?: () => void;
}

interface SidebarProps {
  navItems: NavItem[];
  footerItems: NavItem[];
  activeKey?: string;
  onSelect?: (key: string) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Given when the sidebar is shown as a drawer on small screens. */
  onClose?: () => void;
}

export function Sidebar({ navItems, footerItems, activeKey, onSelect, collapsed = false, onToggleCollapsed, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const select = (item: NavItem) => {
    if (item.onClick) item.onClick();
    else onSelect?.(item.key);
    onClose?.();
  };

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderItem = (item: NavItem) => {
    const isActive = activeKey === item.key;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => select(item)}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        } ${collapsed ? 'justify-center' : ''}`}
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">{item.icon}</span>
        {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
        {!collapsed && item.badge != null && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">{item.badge}</span>
        )}
      </button>
    );
  };

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
        <BrandLogo compact={collapsed} onClick={() => navigate('/')} />
        {onClose ? (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu"><X /></Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapsed}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        )}
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">{navItems.map(renderItem)}</nav>
      {footerItems.length > 0 && <div className="space-y-1 border-t px-3 py-2">{footerItems.map(renderItem)}</div>}

      <div className={`flex shrink-0 items-center gap-2.5 border-t p-3 ${collapsed ? 'flex-col' : ''}`}>
        <Avatar name={user?.fullName || user?.email} />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.fullName || 'User'}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.role === 'CANDIDATE' ? 'Candidate' : user?.role === 'ADMIN' ? 'Admin' : 'HR'}</p>
          </div>
        )}
        <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={signOut} title="Sign out" aria-label="Sign out">
          <LogOut />
        </Button>
      </div>
    </div>
  );
}
