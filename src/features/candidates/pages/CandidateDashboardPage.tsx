import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Briefcase, Calendar, FileSearch, FileText, ListTodo } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { EmptyState } from '@/components/common/EmptyState.js';
import { Loader } from '@/components/common/Loader.js';
import { DashboardLayout } from '@/components/layout/DashboardLayout.js';
import type { NavItem } from '@/components/layout/Sidebar.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { ApplicationCard } from '@/features/candidates/components/ApplicationCard.js';
import { CandidateFeedbackModal } from '@/features/candidates/components/CandidateFeedbackModal.js';
import { CandidateProfileCard } from '@/features/candidates/components/CandidateProfileCard.js';
import { CandidateProfileModals, type ProfileModal } from '@/features/candidates/components/CandidateProfileModals.js';
import { CandidateRatingModal } from '@/features/candidates/components/CandidateRatingModal.js';
import { InterviewAvailability } from '@/features/candidates/components/InterviewAvailability.js';
import { ResumeOptimizer } from '@/features/candidates/components/ResumeOptimizer.js';
import { useAnalyseCv } from '@/features/candidates/hooks/useAnalyseCv.js';
import { useCandidateApplications } from '@/features/candidates/hooks/useCandidateApplications.js';
import { useResumeOptimizer } from '@/features/candidates/hooks/useResumeOptimizer.js';
import { useGetCandidateProfileQuery, useRateSkillsMutation } from '@/features/candidates/services/candidatesApi.js';
import type { Application } from '@/features/candidates/types/application.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const INTERVIEW_STAGES = ['SHORTLISTED', 'INTERVIEW_SCHEDULED'];

export function CandidateDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'availability' ? 'scheduler' : 'applications');
  const [ratingApp, setRatingApp] = useState<Application | null>(null);
  const [feedbackApp, setFeedbackApp] = useState<Application | null>(null);
  const [profileModal, setProfileModal] = useState<ProfileModal | null>(null);

  const { applications, isLoading, isError, refetch } = useCandidateApplications();
  const { data: profile } = useGetCandidateProfileQuery();
  const [rateSkills, { isLoading: isSavingRatings }] = useRateSkillsMutation();
  const { analyse, isAnalysing } = useAnalyseCv();
  const optimizer = useResumeOptimizer();

  const interviewApps = applications.filter((app) => INTERVIEW_STAGES.includes(app.status));
  const hasInterviewStage = interviewApps.length > 0;

  useEffect(() => {
    if (activeTab === 'scheduler' && !hasInterviewStage && !isLoading) setActiveTab('applications');
  }, [activeTab, hasInterviewStage, isLoading]);

  const saveRatings = async (ratings: { skillName: string; rating: number }[]) => {
    if (!ratingApp) return;
    try {
      await rateSkills({ applicationId: ratingApp.id, ratings }).unwrap();
      toast.success('Your ratings are saved.');
      setRatingApp(null);
      navigate(`/assessment/${ratingApp.id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Your ratings could not be saved. Please try again.'));
    }
  };

  const navItems: NavItem[] = [
    { key: 'applications', label: 'Applications', icon: <ListTodo className="h-4 w-4" />, badge: applications.length || undefined },
    ...(hasInterviewStage ? [{ key: 'scheduler', label: 'Availability', icon: <Calendar className="h-4 w-4" /> }] : []),
    { key: 'resume-optimization', label: 'Resume Optimizer', icon: <FileSearch className="h-4 w-4" /> },
    { key: 'tests', label: 'My Tests', icon: <FileText className="h-4 w-4" />, onClick: () => navigate('/candidate/tests') },
  ];

  const headers: Record<string, { title: string; subtitle: string; crumb: string }> = {
    applications: {
      title: `Welcome back, ${user?.fullName?.split(' ')[0] || 'Candidate'}`,
      subtitle: 'Track your applications, assessments, and interview steps.',
      crumb: 'Applications',
    },
    scheduler: { title: 'Interview Availability', subtitle: 'Share preferred time slots with the recruiting team.', crumb: 'Interview availability' },
    'resume-optimization': { title: 'Resume Optimizer', subtitle: 'Compare your CV against a job description and identify gaps.', crumb: 'Resume optimizer' },
  };
  const header = headers[activeTab];

  return (
    <DashboardLayout
      navItems={navItems}
      activeKey={activeTab}
      onSelect={(tab) => {
        setActiveTab(tab);
        setSearchParams({});
      }}
      title={header.title}
      subtitle={header.subtitle}
      breadcrumbs={[{ label: 'Candidate workspace', href: '/candidate-dashboard' }, { label: header.crumb, current: true }]}
      footerItems={[{ key: 'jobs', label: 'Browse Jobs', icon: <Briefcase className="h-4 w-4" />, onClick: () => navigate('/') }]}
    >
      {activeTab === 'applications' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <section className="space-y-4 lg:col-span-2">
            <h2 className="text-base font-semibold">Your applications</h2>
            {isLoading && <Loader label="Loading your applications..." />}
            {isError && applications.length === 0 && <RetryAlert title="Could not load your applications" onRetry={() => void refetch()} />}
            {!isLoading && !isError && applications.length === 0 && (
              <EmptyState icon={Briefcase} title="No Applications">
                <p>You haven't applied for any jobs yet.</p>
                <Button className="mt-4" onClick={() => navigate('/')}>Browse open jobs</Button>
              </EmptyState>
            )}
            {applications.map((app) => (
              <ApplicationCard
                key={app.id}
                app={app}
                cvAnalysisFailed={profile?.cvAnalysis?.status === 'FAILED'}
                onRateSkills={setRatingApp}
                onViewFeedback={setFeedbackApp}
              />
            ))}
          </section>
          <section className="space-y-4">
            <h2 className="text-base font-semibold">Your profile</h2>
            <CandidateProfileCard onOpenModal={setProfileModal} />
          </section>
        </div>
      )}

      {activeTab === 'scheduler' && hasInterviewStage && (
        <InterviewAvailability
          applications={interviewApps}
          selectedId={searchParams.get('appId') ?? searchParams.get('applicationId')}
          onSelect={(appId) => setSearchParams({ appId })}
        />
      )}

      {activeTab === 'resume-optimization' && <ResumeOptimizer optimizer={optimizer} storedCvName={profile?.resumes?.[0]?.fileName} />}

      <CandidateRatingModal
        key={`rating-${ratingApp?.id}`}
        ratingApp={ratingApp}
        cvAnalysis={profile?.cvAnalysis}
        onClose={() => setRatingApp(null)}
        onSave={saveRatings}
        isPending={isSavingRatings}
        onAnalyse={() => void analyse(ratingApp?.id)}
        isAnalysing={isAnalysing}
      />
      {feedbackApp && <CandidateFeedbackModal key={feedbackApp.id} app={feedbackApp} onClose={() => setFeedbackApp(null)} />}
      <CandidateProfileModals open={profileModal} onClose={() => setProfileModal(null)} />
    </DashboardLayout>
  );
}
