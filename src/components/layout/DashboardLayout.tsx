import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, LogOut, X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider.js';
import { Button } from '@/components/ui/Button/index.js';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar/index.js';
import { BrandLogo } from './BrandLogo.js';
import { Breadcrumb, type BreadcrumbItem } from './Breadcrumb.js';

export interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  onClick?: () => void;
}

interface DashboardLayoutProps {
  children?: React.ReactNode;
  navItems?: NavItem[];
  activeKey?: string;
  onSelect?: (key: string) => void;
  title?: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  footerItems?: NavItem[];
  breadcrumbs?: BreadcrumbItem[];
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  navItems = [],
  activeKey,
  onSelect,
  title,
  subtitle,
  headerActions,
  footerItems = [],
  breadcrumbs = [],
}) => {
  const { user, logout, themeMode, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (user?.fullName || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleNavClick = (item: NavItem) => {
    if (item.onClick) {
      item.onClick();
    } else if (onSelect) {
      onSelect(item.key);
    }
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-card">
      <div className="h-16 px-4 flex items-center justify-between border-b shrink-0">
        <BrandLogo compact={!isMobile && collapsed} onClick={() => navigate('/')} />
        {isMobile ? (
          <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground hidden lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </Button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              title={!isMobile && collapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              } ${!isMobile && collapsed ? 'justify-center' : ''}`}
            >
              <span className="shrink-0 w-4 h-4 flex items-center justify-center">{item.icon}</span>
              {(isMobile || !collapsed) && (
                <>
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {footerItems.length > 0 && (
        <div className="py-2 px-2.5 border-t space-y-0.5">
          {footerItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              title={!isMobile && collapsed ? item.label : undefined}
              aria-label={item.label}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer ${
                !isMobile && collapsed ? 'justify-center' : ''
              }`}
            >
              <span className="shrink-0 w-4 h-4 flex items-center justify-center">{item.icon}</span>
              {(isMobile || !collapsed) && <span className="truncate flex-1 text-left">{item.label}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="p-3 border-t shrink-0">
        <div className={`flex items-center gap-2.5 ${!isMobile && collapsed ? 'flex-col' : ''}`}>
          <Avatar className="w-8 h-8 border shrink-0">
            <AvatarFallback className="text-xs font-semibold bg-muted text-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground truncate">{user?.fullName || 'User'}</p>
              <p className="text-[11px] text-muted-foreground truncate capitalize">
                {user?.role?.toLowerCase() || 'member'}
              </p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground hover:text-destructive shrink-0"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  // Fallback for router outlet usage
  if (!children && navItems.length === 0) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen border-r shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[60px]' : 'w-[240px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[260px] max-w-[80vw] h-full border-r shadow-xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 min-h-16 bg-card/95 backdrop-blur border-b px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 lg:hidden shrink-0"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </Button>
            <div className="min-w-0">
              {title && <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">{title}</h1>}
              {subtitle && <p className="text-xs text-muted-foreground truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto w-full">
            {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
