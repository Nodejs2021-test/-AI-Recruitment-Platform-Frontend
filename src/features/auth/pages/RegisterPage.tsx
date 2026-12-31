import { Link, useLocation } from 'react-router-dom';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { RegisterForm } from '@/features/auth/components/RegisterForm.js';
import { useRedirectAfterLogin } from '@/features/auth/hooks/useRedirectAfterLogin.js';

export function RegisterPage() {
  const { search, state } = useLocation();
  useRedirectAfterLogin();

  return (
    <AuthLayout
      title="Create account"
      description="Upload your resume once to apply and track progress."
      footer={<>Already have an account? <Link to={{ pathname: '/login', search }} state={state} className="font-medium text-primary hover:underline">Sign In</Link></>}
    >
      <RegisterForm />
    </AuthLayout>
  );
}
