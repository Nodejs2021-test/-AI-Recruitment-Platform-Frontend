import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Loader, PageLoader } from '@/components/common/Loader.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/common/Tabs.js';
import { Breadcrumb } from '@/components/layout/Breadcrumb.js';
import { TestReportDetails } from '@/features/assessments/components/TestReportDetails.js';
import { useGetTestReportQuery, useRetryReportAnalysisMutation } from '@/features/assessments/services/assessmentsApi.js';
import { useGetApplicantDetailsQuery } from '@/features/candidates/services/candidatesApi.js';
import { ApplicantNotes } from '@/features/hr/components/ApplicantNotes.js';
import { ApplicantSkills } from '@/features/hr/components/ApplicantSkills.js';
import { ApplicantStatusForm } from '@/features/hr/components/ApplicantStatusForm.js';
import { ApplicantSummary } from '@/features/hr/components/ApplicantSummary.js';
import { ApplicantTimeline } from '@/features/hr/components/ApplicantTimeline.js';
import { ScheduleInterviewForm } from '@/features/interviews/components/ScheduleInterviewForm.js';
import { SHORTLISTED_OR_LATER } from '@/utils/constants.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const TESTED_STATUSES = ['ASSESSMENT_COMPLETED', 'ASSESSMENT_QUALIFIED', 'ASSESSMENT_FAILED', 'HR_REVIEW', ...SHORTLISTED_OR_LATER];

// Hidden rather than removed, so typed text survives switching tabs.
const KEEP_MOUNTED = { forceMount: true, className: 'mt-4 space-y-6 data-[state=inactive]:hidden' } as const;

function parseCv(data: unknown): any {
  try {
    return typeof data === 'string' ? JSON.parse(data) : data;
  } catch {
    return null;
  }
}

export function CandidateDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const applicationId = parseInt(id!, 10);
  const [activeTab, setActiveTab] = useState('evaluation');

  const { data: app, isLoading } = useGetApplicantDetailsQuery(applicationId);
  const hasTest = Boolean(app) && (app.score !== null || TESTED_STATUSES.includes(app.status));
  const { data: report, isLoading: isReportLoading } = useGetTestReportQuery(applicationId, { skip: !hasTest });
  const [retryAnalysis, { isLoading: isRetrying }] = useRetryReportAnalysisMutation();

  const handleRetryAnalysis = async () => {
    try {
      await retryAnalysis(applicationId).unwrap();
      toast.success('The AI analysis is ready.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'The AI analysis could not be created. Please try again.'));
    }
  };

  if (isLoading) return <PageLoader label="Loading applicant..." />;

  const back = <Button variant="ghost" onClick={() => navigate('/hr-dashboard')}><ArrowLeft /> Back to Workspace</Button>;

  if (!app) {
    return (
      <main className="mx-auto max-w-xl space-y-4 p-8">
        <Alert variant="destructive">We could not load this applicant. The application may have been removed.</Alert>
        {back}
      </main>
    );
  }

  const cv = parseCv(app.candidate.resumes?.[0]?.parsedData);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-2 sm:px-4">{back}<StatusBadge status={app.status} /></div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Breadcrumb items={[{ label: 'Applicants', href: '/hr-dashboard' }, { label: app.candidate.user?.fullName || 'Applicant', current: true }]} />
        <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <ApplicantSummary app={app} />
            <ApplicantStatusForm app={app} />
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="min-w-0 lg:col-span-2">
            <TabsList aria-label="Applicant details">
              <TabsTrigger value="evaluation">Evaluation & Skills</TabsTrigger>
              {hasTest && <TabsTrigger value="tests">Test Analysis</TabsTrigger>}
              <TabsTrigger value="timeline">Application Timeline</TabsTrigger>
              <TabsTrigger value="scheduler">Interview Scheduler</TabsTrigger>
            </TabsList>

            <TabsContent value="evaluation" {...KEEP_MOUNTED}>
              <Card className="grid grid-cols-2 divide-x">
                <div className="p-5"><p className="text-sm text-muted-foreground">Assessment score</p><p className="mt-1 text-2xl font-semibold tabular-nums">{app.score !== null ? `${app.score}%` : 'N/A'}</p></div>
                <div className="p-5"><p className="text-sm text-muted-foreground">AI recommendation</p><p className="mt-1 text-2xl font-semibold capitalize">{(app.recommendation || 'Pending').toLowerCase()}</p></div>
              </Card>
              <ApplicantSkills app={app} testResults={report?.skillResults} cvAnalysisFailed={cv?.analysisStatus === 'FAILED'} />
              {cv?.summary && (
                <Card className="space-y-2 p-5 sm:p-6">
                  <h3 className="text-base font-semibold">CV summary</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{cv.summary}</p>
                </Card>
              )}
              <ApplicantNotes applicationId={app.id} notes={app.notes || []} />
            </TabsContent>

            {hasTest && (
              <TabsContent value="tests" className="mt-4">
                {isReportLoading ? <Loader label="Loading test report..." />
                  : report ? <TestReportDetails report={report} onRetryAnalysis={handleRetryAnalysis} isRetryingAnalysis={isRetrying} />
                  : <Alert>No test report available for this candidate.</Alert>}
              </TabsContent>
            )}
            <TabsContent value="timeline" className="mt-4"><ApplicantTimeline app={app} /></TabsContent>
            <TabsContent value="scheduler" {...KEEP_MOUNTED}><ScheduleInterviewForm applicationId={app.id} candidateId={app.candidateId} /></TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
