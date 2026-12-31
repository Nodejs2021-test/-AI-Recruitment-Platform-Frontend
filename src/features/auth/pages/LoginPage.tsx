import { Link, useLocation } from 'react-router-dom';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { LoginForm } from '@/features/auth/components/LoginForm.js';
import { useRedirectAfterLogin } from '@/features/auth/hooks/useRedirectAfterLogin.js';

export function LoginPage() {
  const { search, state } = useLocation();
  useRedirectAfterLogin();

  return (
    <AuthLayout
      title="Sign in"
      description="Enter your credentials to access your workspace."
      footer={<>Don't have an account? <Link to={{ pathname: '/register', search }} state={state} className="font-medium text-primary hover:underline">Register</Link></>}
    >
      <LoginForm />
    </AuthLayout>
  );
}
