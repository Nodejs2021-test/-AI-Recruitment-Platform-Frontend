import { toast } from 'react-toastify';
import { RetryAlert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { useRetryInterviewEvaluationMutation } from '@/features/interviews/services/interviewsApi.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const TEXTS = [
  ['technicalKnowledge', 'Technical knowledge'],
  ['communicationSkills', 'Communication'],
  ['confidenceLevel', 'Confidence'],
  ['problemSolvingAbility', 'Problem solving'],
  ['overallPerformance', 'Overall'],
] as const;

const MISSING = ['FAILED', 'PENDING_RETRY'];

function MissingReport({ interviewId }: { interviewId: number }) {
  const [evaluate, { isLoading }] = useRetryInterviewEvaluationMutation();
  const retry = async () => {
    try {
      await evaluate(interviewId).unwrap();
      toast.success('The interview evaluation is ready.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'The interview could not be evaluated. Please try again.'));
    }
  };
  return (
    <RetryAlert onRetry={retry} isRetrying={isLoading} retryLabel={isLoading ? 'Evaluating...' : undefined}>
      The AI evaluation isn't available yet. The candidate's answers are saved.
    </RetryAlert>
  );
}

/** The AI evaluation of an interview, or a way to request it when it is missing. */
export function InterviewReport({ interview }: { interview: any }) {
  const report = interview.evaluationReport;
  const isAvailable = Boolean(report) && !MISSING.includes(report.evaluationStatus);
  if (!isAvailable && interview.status !== 'COMPLETED') return null;

  return (
    <section className="space-y-3 border-t pt-4" aria-label="AI interview report">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">AI Interview Report</h4>
        {isAvailable && report.recommendation && <Badge variant="outline">{report.recommendation}</Badge>}
      </div>
      {!isAvailable ? <MissingReport interviewId={interview.id} /> : (
        <dl className="space-y-2 text-sm">
          {TEXTS.filter(([key]) => report[key]).map(([key, label]) => (
            <div key={key}><dt className="font-medium">{label}</dt><dd className="text-muted-foreground">{String(report[key])}</dd></div>
          ))}
          {[['Strengths', report.strengths], ['Areas for improvement', report.areasForImprovement]].map(([label, items]) => (
            Array.isArray(items) && items.length > 0 && (
              <div key={label}>
                <dt className="font-medium">{label}</dt>
                <dd><ul className="list-disc pl-5 text-muted-foreground">{items.map((item: string) => <li key={item}>{item}</li>)}</ul></dd>
              </div>
            )
          ))}
        </dl>
      )}
    </section>
  );
}
