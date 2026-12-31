import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import type { UserRole } from '@/types/common.js';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children?: ReactNode;
}

/** Sends visitors to the sign-in page, and signed-in users without the role to their own dashboard. */
export const ProtectedRoute = ({ allowedRoles, children }: ProtectedRouteProps) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  const userRole = user.role?.toUpperCase() as UserRole;
  if (!allowedRoles.includes(userRole)) {
    return <Navigate to={userRole === 'HR' || userRole === 'ADMIN' ? '/hr-dashboard' : '/candidate-dashboard'} replace />;
  }

  return children ?? <Outlet />;
};
