import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Navigate } from 'react-router-dom';

const JobPortalPage = lazy(() => import('@/modules/jobs/job-portal.page.js').then((module) => ({ default: module.JobPortalPage })));
const LoginPage = lazy(() => import('@/modules/auth/login.page.js').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('@/modules/auth/register.page.js').then((module) => ({ default: module.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/modules/auth/forgot-password.page.js').then((module) => ({ default: module.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/modules/auth/reset-password.page.js').then((module) => ({ default: module.ResetPasswordPage })));

const withSuspense = (element: ReactNode) => (
  <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading page...</div>}>
    {element}
  </Suspense>
);

export const publicRoutes = [
  <Route key="job-portal" path="/" element={withSuspense(<JobPortalPage />)} />,
  <Route key="login" path="/login" element={withSuspense(<LoginPage />)} />,
  <Route key="register" path="/register" element={withSuspense(<RegisterPage />)} />,
  <Route key="forgot-password" path="/forgot-password" element={withSuspense(<ForgotPasswordPage />)} />,
  <Route key="reset-password" path="/reset-password" element={withSuspense(<ResetPasswordPage />)} />,
  // Redirect old combined path
  <Route key="login-register-redirect" path="/login-register" element={<Navigate to="/login" replace />} />,
];
