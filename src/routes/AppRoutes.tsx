import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from '@/components/common/Loader.js';
import { ProtectedRoute } from './ProtectedRoute.js';

const JobPortalPage = lazy(() => import('@/features/jobs/pages/JobPortalPage.js').then((m) => ({ default: m.JobPortalPage })));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage.js').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage.js').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage.js').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage.js').then((m) => ({ default: m.ResetPasswordPage })));
const CandidateDashboardPage = lazy(() => import('@/features/candidates/pages/CandidateDashboardPage.js').then((m) => ({ default: m.CandidateDashboardPage })));
const AssessmentPage = lazy(() => import('@/features/assessments/pages/AssessmentPage.js').then((m) => ({ default: m.AssessmentPage })));
const CandidateTestsPage = lazy(() => import('@/features/assessments/pages/CandidateTestsPage.js').then((m) => ({ default: m.CandidateTestsPage })));
const CandidateTestReportPage = lazy(() => import('@/features/assessments/pages/CandidateTestReportPage.js').then((m) => ({ default: m.CandidateTestReportPage })));
const VideoInterviewPage = lazy(() => import('@/features/interviews/pages/VideoInterviewPage.js').then((m) => ({ default: m.VideoInterviewPage })));
const HRDashboardPage = lazy(() => import('@/features/hr/pages/HRDashboardPage.js').then((m) => ({ default: m.HRDashboardPage })));
const CandidateDetailsPage = lazy(() => import('@/features/hr/pages/CandidateDetailsPage.js').then((m) => ({ default: m.CandidateDetailsPage })));

export const AppRoutes = () => (
  <BrowserRouter>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<JobPortalPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        {/* Links to the old combined page still work. */}
        <Route path="/login-register" element={<Navigate to="/login" replace />} />

        <Route element={<ProtectedRoute allowedRoles={['CANDIDATE']} />}>
          <Route path="/candidate-dashboard" element={<CandidateDashboardPage />} />
          <Route path="/candidate/tests" element={<CandidateTestsPage />} />
          <Route path="/candidate/tests/:applicationId" element={<CandidateTestReportPage />} />
          <Route path="/assessment/:id" element={<AssessmentPage />} />
          <Route path="/interview/:id" element={<VideoInterviewPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']} />}>
          <Route path="/hr-dashboard" element={<HRDashboardPage />} />
          <Route path="/applicant-details/:id" element={<CandidateDetailsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);
