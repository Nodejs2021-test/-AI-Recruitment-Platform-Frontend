import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Briefcase } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { EmptyState } from '@/components/common/EmptyState.js';
import { Loader } from '@/components/common/Loader.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { ApplicationCard } from '@/features/candidates/components/ApplicationCard.js';
import { CandidateFeedbackModal } from '@/features/candidates/components/CandidateFeedbackModal.js';
import { CandidateLayout } from '@/features/candidates/components/CandidateLayout.js';
import { CandidateProfileCard } from '@/features/candidates/components/CandidateProfileCard.js';
import { CandidateProfileModals, type ProfileModal } from '@/features/candidates/components/CandidateProfileModals.js';
import { CandidateRatingModal } from '@/features/candidates/components/CandidateRatingModal.js';
import { InterviewAvailability } from '@/features/candidates/components/InterviewAvailability.js';
import { ResumeOptimizer } from '@/features/candidates/components/ResumeOptimizer.js';
import { useAnalyseCv } from '@/features/candidates/hooks/useAnalyseCv.js';
import { useCandidateApplications } from '@/features/candidates/hooks/useCandidateApplications.js';
import { useResumeOptimizer } from '@/features/candidates/hooks/useResumeOptimizer.js';
import { useGetCandidateProfileQuery, useRateSkillsMutation } from '@/features/candidates/services/candidatesApi.js';
import { hasInterviewStage, type Application } from '@/features/candidates/types/application.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export function CandidateDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [ratingApp, setRatingApp] = useState<Application | null>(null);
  const [feedbackApp, setFeedbackApp] = useState<Application | null>(null);
  const [profileModal, setProfileModal] = useState<ProfileModal | null>(null);

  const { applications, isLoading, isError, refetch } = useCandidateApplications();
  const { data: profile } = useGetCandidateProfileQuery();
  const [rateSkills, { isLoading: isSavingRatings }] = useRateSkillsMutation();
  const { analyse, isAnalysing } = useAnalyseCv();
  const optimizer = useResumeOptimizer();

  const interviewApps = applications.filter(hasInterviewStage);
  const tab = searchParams.get('tab');
  const canOpenAvailability = isLoading || interviewApps.length > 0;
  const activeTab = tab === 'resume-optimizer' || (tab === 'availability' && canOpenAvailability) ? tab : 'applications';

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

  const headers: Record<typeof activeTab, { title: string; subtitle: string; crumb: string }> = {
    applications: {
      title: `Welcome back, ${user?.fullName?.split(' ')[0] || 'Candidate'}`,
      subtitle: 'Track your applications, assessments, and interview steps.',
      crumb: 'Applications',
    },
    availability: { title: 'Interview Availability', subtitle: 'Share preferred time slots with the recruiting team.', crumb: 'Interview availability' },
    'resume-optimizer': { title: 'Resume Optimizer', subtitle: 'Compare your CV against a job description and identify gaps.', crumb: 'Resume optimizer' },
  };
  const header = headers[activeTab];

  return (
    <CandidateLayout
      active={activeTab}
      title={header.title}
      subtitle={header.subtitle}
      breadcrumbs={[{ label: header.crumb, current: true }]}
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

      {activeTab === 'availability' && interviewApps.length > 0 && (
        <InterviewAvailability
          applications={interviewApps}
          selectedId={searchParams.get('appId') ?? searchParams.get('applicationId')}
          onSelect={(appId) => setSearchParams({ tab: 'availability', appId })}
        />
      )}

      {activeTab === 'resume-optimizer' && <ResumeOptimizer optimizer={optimizer} storedCvName={profile?.resumes?.[0]?.fileName} />}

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
    </CandidateLayout>
  );
}
