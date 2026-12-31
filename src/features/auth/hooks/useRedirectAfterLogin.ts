import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth.js';

/** Sends a signed-in visitor to the page they asked for, or to their dashboard. */
export function useRedirectAfterLogin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (!user) return;
    const applyJobId = searchParams.get('applyJobId');
    const isHr = ['HR', 'ADMIN'].includes(user.role?.toUpperCase());
    const target = applyJobId
      ? `/?applyJobId=${encodeURIComponent(applyJobId)}`
      : location.state?.from || (isHr ? '/hr-dashboard' : '/candidate-dashboard');
    navigate(target, { replace: true });
  }, [user, navigate, searchParams, location.state]);
}
