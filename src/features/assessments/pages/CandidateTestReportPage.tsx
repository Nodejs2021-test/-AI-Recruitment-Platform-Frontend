import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Loader } from '@/components/common/Loader.js';
import { AssessmentHistoryLayout } from '@/features/assessments/components/AssessmentHistoryLayout.js';
import { TestReportDetails } from '@/features/assessments/components/TestReportDetails.js';
import { useGetTestReportQuery } from '@/features/assessments/services/assessmentsApi.js';

export function CandidateTestReportPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const appId = parseInt(applicationId || '0', 10);
  const { data: report, isLoading } = useGetTestReportQuery(appId, { skip: !appId });

  return (
    <AssessmentHistoryLayout
      title="Test report"
      subtitle="Your score, answers and results for each skill."
      breadcrumbs={[{ label: 'Assessment history', href: '/candidate/tests' }, { label: 'Test report', current: true }]}
    >
      <div className="max-w-4xl">
        {isLoading ? <Loader label="Loading test report..." /> : report ? <TestReportDetails report={report} /> : (
          <>
            <Alert variant="destructive" title="Report not found">This test report could not be loaded.</Alert>
            <Button variant="outline" onClick={() => navigate('/candidate/tests')} className="mt-4"><ArrowLeft /> Back to Test History</Button>
          </>
        )}
      </div>
    </AssessmentHistoryLayout>
  );
}
