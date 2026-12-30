import React, { lazy, Suspense } from 'react';
import { Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider.js';

const CandidateDashboardPage = lazy(() => import('@/modules/candidates/candidate-dashboard.page.js').then((m) => ({ default: m.CandidateDashboardPage })));
const AssessmentPage = lazy(() => import('@/modules/assessment/assessment.page.js').then((m) => ({ default: m.AssessmentPage })));
const CandidateTestsPage = lazy(() => import('@/modules/assessment/candidate-tests.page.js').then((m) => ({ default: m.CandidateTestsPage })));
const CandidateTestReportPage = lazy(() => import('@/modules/assessment/candidate-test-report.page.js').then((m) => ({ default: m.CandidateTestReportPage })));
const HRDashboardPage = lazy(() => import('@/modules/interviews/hr-dashboard.page.js').then((m) => ({ default: m.HRDashboardPage })));
const CandidateDetailsPage = lazy(() => import('@/modules/interviews/candidate-details.page.js').then((m) => ({ default: m.CandidateDetailsPage })));
const VideoInterviewPage = lazy(() => import('@/modules/interviews/video-interview.page.js').then((m) => ({ default: m.VideoInterviewPage })));

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading workspace...</div>}>
    {element}
  </Suspense>
);

interface GuardProps {
  children: React.ReactNode;
  allowedRoles: Array<'ADMIN' | 'HR' | 'CANDIDATE'>;
}

export const PrivateRoute: React.FC<GuardProps> = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  const userRole = user.role?.toUpperCase();
  const isAllowed = allowedRoles.some(role => role.toUpperCase() === userRole);

  if (!isAllowed) {
    return <Navigate to={userRole === 'HR' || userRole === 'ADMIN' ? '/hr-dashboard' : '/candidate-dashboard'} replace />;
  }

  return <>{children}</>;
};

export const protectedRoutes = [
  <Route
    key="candidate-dashboard"
    path="/candidate-dashboard"
    element={
      <PrivateRoute allowedRoles={['CANDIDATE']}>
        {withSuspense(<CandidateDashboardPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="candidate-tests"
    path="/candidate/tests"
    element={
      <PrivateRoute allowedRoles={['CANDIDATE']}>
        {withSuspense(<CandidateTestsPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="candidate-test-report"
    path="/candidate/tests/:applicationId"
    element={
      <PrivateRoute allowedRoles={['CANDIDATE']}>
        {withSuspense(<CandidateTestReportPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="assessment"
    path="/assessment/:id"
    element={
      <PrivateRoute allowedRoles={['CANDIDATE']}>
        {withSuspense(<AssessmentPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="interview"
    path="/interview/:id"
    element={
      <PrivateRoute allowedRoles={['CANDIDATE']}>
        {withSuspense(<VideoInterviewPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="hr-dashboard"
    path="/hr-dashboard"
    element={
      <PrivateRoute allowedRoles={['HR', 'ADMIN']}>
        {withSuspense(<HRDashboardPage />)}
      </PrivateRoute>
    }
  />,
  <Route
    key="applicant-details"
    path="/applicant-details/:id"
    element={
      <PrivateRoute allowedRoles={['HR', 'ADMIN']}>
        {withSuspense(<CandidateDetailsPage />)}
      </PrivateRoute>
    }
  />,
];
