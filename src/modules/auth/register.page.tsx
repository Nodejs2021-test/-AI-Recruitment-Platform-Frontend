import { useLocation, useNavigate } from 'react-router-dom';
import { RegisterForm } from './register-form.component.js';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { Button } from '@/components/ui/Button/index.js';
import { useRedirectAfterLogin } from './use-redirect-after-login.js';
import { BrandLogo } from '@/components/layout/BrandLogo.js';

export function RegisterPage() {
  const navigate = useNavigate();
  const { search, state } = useLocation();
  useRedirectAfterLogin();

  return (
    <AuthLayout
      marketingTitle={<>Structured hiring.<br /><span className="text-slate-400">Clearer decisions.</span></>}
      marketingDesc="Manage open roles, evaluate candidates with transparent assessments, and coordinate interviews from a single workspace."
    >
      <div className="mb-8">
        <BrandLogo onClick={() => navigate('/')} />
      </div>

      <h2 className="text-2xl font-semibold tracking-tight mb-1.5">Create account</h2>
      <p className="text-sm text-muted-foreground mb-6">Upload your resume once to apply and track progress.</p>

      <RegisterForm />

      <div className="mt-8 text-center text-sm font-medium text-muted-foreground">
        Already have an account?{' '}
        <Button variant="link" className="p-0 h-auto font-bold" onClick={() => navigate({ pathname: '/login', search }, { state })}>
          Sign In
        </Button>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
