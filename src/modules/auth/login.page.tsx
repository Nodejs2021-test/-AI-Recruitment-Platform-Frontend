import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoginForm } from './login-form.component.js';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { Button } from '@/components/ui/Button/index.js';
import { useAuth } from '@/app/providers/AuthProvider.js';
import { BrandLogo } from '@/components/layout/BrandLogo.js';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const applyJobId = searchParams.get('applyJobId');
      if (applyJobId) {
        navigate(`/?applyJobId=${applyJobId}`, { replace: true });
      } else if (user.role?.toUpperCase() === 'HR' || user.role?.toUpperCase() === 'ADMIN') {
        navigate('/hr-dashboard', { replace: true });
      } else {
        navigate('/candidate-dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, isLoading, navigate, searchParams]);

  if (isLoading) {
    return null;
  }

  return (
    <AuthLayout
      marketingTitle={<>Structured hiring.<br /><span className="text-slate-400">Clearer decisions.</span></>}
      marketingDesc="Manage open roles, evaluate candidates with transparent assessments, and coordinate interviews from a single workspace."
    >
      <div className="mb-8">
        <BrandLogo onClick={() => navigate('/')} />
      </div>

      <h2 className="text-2xl font-semibold tracking-tight mb-1.5">Sign in</h2>
      <p className="text-sm text-muted-foreground mb-6">Enter your credentials to access your workspace.</p>

      <LoginForm />

      <div className="mt-8 text-center text-sm font-medium text-muted-foreground">
        Don't have an account?{' '}
        <Button variant="link" className="p-0 h-auto font-bold" onClick={() => navigate('/register')}>
          Register
        </Button>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
