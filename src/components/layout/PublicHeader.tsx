import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { BrandLogo } from '@/components/layout/BrandLogo.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';

/** Top bar of the pages that are open to everyone. */
export function PublicHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dashboard = user && ['HR', 'ADMIN'].includes(user.role?.toUpperCase()) ? '/hr-dashboard' : '/candidate-dashboard';

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo onClick={() => navigate('/')} />
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Button variant="outline" size="sm" aria-label="Dashboard" onClick={() => navigate(dashboard)}><LayoutDashboard /> <span className="hidden sm:inline">Dashboard</span></Button>
              <Button variant="ghost" size="sm" aria-label="Logout" onClick={() => { logout(); navigate('/'); }}><LogOut /> <span className="hidden sm:inline">Logout</span></Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign In</Button>
              <Button size="sm" onClick={() => navigate('/register')}>Create account</Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
