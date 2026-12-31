import { Link } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { Card } from '@/components/common/Card.js';
import { EmptyState } from '@/components/common/EmptyState.js';
import { Loader } from '@/components/common/Loader.js';
import { AssessmentHistoryLayout } from '@/features/assessments/components/AssessmentHistoryLayout.js';
import { useGetCandidateTestsQuery } from '@/features/assessments/services/assessmentsApi.js';
import { TEST_OUTCOMES } from '@/utils/constants.js';

export function CandidateTestsPage() {
  const { data, isLoading, isError, isFetching, refetch } = useGetCandidateTestsQuery();
  const tests = data?.tests || [];

  return (
    <AssessmentHistoryLayout
      title="My Assessment History"
      subtitle="Test scores, outcomes, and skill results for each position you applied for."
      breadcrumbs={[{ label: 'Assessment history', current: true }]}
    >
      {isLoading && <Loader label="Loading your tests..." />}
      {isError && <RetryAlert className="max-w-xl" onRetry={() => void refetch()} isRetrying={isFetching}>We could not load your tests.</RetryAlert>}
      {!isLoading && !isError && tests.length === 0 && (
        <EmptyState icon={FileText} title="No tests yet">When you apply for a job and complete its assessment, your test report is saved here.</EmptyState>
      )}
      {tests.length > 0 && (
        <Card>
          <ul className="divide-y">
            {tests.map((test: any) => (
              <li key={test.applicationId} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5">
                <div className="min-w-[200px] flex-1">
                  <h2 className="text-base font-semibold">{test.jobTitle}</h2>
                  <p className="text-sm text-muted-foreground">{[test.department, new Date(test.testDate).toLocaleDateString(), test.timeTaken].filter(Boolean).join(' · ')}</p>
                </div>
                <span className="text-lg font-semibold tabular-nums">{test.score !== null ? `${test.score}%` : 'N/A'}</span>
                <Badge variant={TEST_OUTCOMES[test.passFailStatus]?.tone ?? 'neutral'}>{TEST_OUTCOMES[test.passFailStatus]?.label ?? test.passFailStatus}</Badge>
                <Link to={`/candidate/tests/${test.applicationId}`} className="flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline">
                  View Detailed Report <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </AssessmentHistoryLayout>
  );
}
