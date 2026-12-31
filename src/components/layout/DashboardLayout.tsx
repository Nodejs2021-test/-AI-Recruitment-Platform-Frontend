import { useState, type ReactNode } from 'react';
import { Breadcrumb, type BreadcrumbItem } from './Breadcrumb.js';
import { Header } from './Header.js';
import { Sidebar, type NavItem } from './Sidebar.js';

interface DashboardLayoutProps {
  children: ReactNode;
  navItems: NavItem[];
  footerItems?: NavItem[];
  activeKey?: string;
  onSelect?: (key: string) => void;
  title?: string;
  subtitle?: string;
  headerActions?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

export function DashboardLayout({
  children, navItems, footerItems = [], activeKey, onSelect, title, subtitle, headerActions, breadcrumbs = [],
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebar = { navItems, footerItems, activeKey, onSelect };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className={`sticky top-0 hidden h-screen shrink-0 border-r transition-[width] duration-200 lg:block ${collapsed ? 'w-[60px]' : 'w-[240px]'}`}>
        <Sidebar {...sidebar} collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-[260px] max-w-[80vw] border-r">
            <Sidebar {...sidebar} onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} subtitle={subtitle} actions={headerActions} onOpenMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
          {children}
        </main>
      </div>
    </div>
  );
}
