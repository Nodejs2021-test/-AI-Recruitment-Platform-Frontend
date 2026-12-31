import { RetryAlert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { Card } from '@/components/common/Card.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/common/Tabs.js';
import { QuestionReview } from '@/features/assessments/components/QuestionReview.js';
import { SkillResults } from '@/features/assessments/components/SkillResults.js';
import { TEST_OUTCOMES } from '@/utils/constants.js';

interface TestReportDetailsProps {
  report: any;
  /** Given only to people who may ask for the AI analysis again. */
  onRetryAnalysis?: () => void;
  isRetryingAnalysis?: boolean;
}

function PointList({ title, points }: { title: string; points: string[] }) {
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      {points.length > 0
        ? <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">{points.map((point) => <li key={point}>{point}</li>)}</ul>
        : <p className="mt-2 text-sm text-muted-foreground">None listed.</p>}
    </div>
  );
}

export function TestReportDetails({ report, onRetryAnalysis, isRetryingAnalysis }: TestReportDetailsProps) {
  const { summary, stats, job, candidate, aiSkillAnalysis: analysis, skillResults = [], questions = [] } = report;
  const outcome = summary && TEST_OUTCOMES[summary.passFailStatus];
  const hasAnalysis = analysis?.available ?? Boolean(analysis?.strengths?.length);

  const figures = stats ? [
    ['Correct', `${stats.correctAnswers} of ${stats.totalQuestions}`],
    ['Incorrect', stats.incorrectAnswers],
    ['Unanswered', stats.unansweredQuestions],
    ['Accuracy', `${stats.accuracyPercentage}%`],
    ['Time taken', summary?.timeTaken],
  ] : [];

  return (
    <div className="space-y-6">
      {summary && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="min-w-0">
              <h2 className="break-words text-lg font-semibold">{job?.title}</h2>
              <p className="mt-0.5 break-words text-sm text-muted-foreground">{candidate?.name} · {new Date(summary.testDate).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={outcome?.tone ?? 'neutral'}>{outcome?.label ?? summary.passFailStatus}</Badge>
              <span className="text-3xl font-semibold tabular-nums">{summary.score}%</span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 border-t p-5 text-sm sm:grid-cols-5 sm:p-6">
            {figures.map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-0.5 font-medium tabular-nums">{value}</dd></div>)}
          </dl>
        </Card>
      )}

      <Tabs defaultValue="questions">
        <TabsList>
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="skills">Skill Results</TabsTrigger>
        </TabsList>
        <TabsContent value="questions" className="mt-4"><QuestionReview questions={questions} /></TabsContent>
        <TabsContent value="skills" className="mt-4 space-y-4">
          {skillResults.length > 0 && <SkillResults results={skillResults} />}
          {hasAnalysis ? (
            <Card className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-2">
              <PointList title="Strengths" points={analysis.strengths || []} />
              <PointList title="Areas for improvement" points={analysis.areasForImprovement || []} />
              <p className="text-xs text-muted-foreground lg:col-span-2">Written by AI from the test results.</p>
            </Card>
          ) : onRetryAnalysis ? (
            <RetryAlert onRetry={onRetryAnalysis} isRetrying={isRetryingAnalysis} retryLabel={isRetryingAnalysis ? 'Analysing...' : undefined}>
              AI analysis isn't available yet. The score and answers are complete without it.
            </RetryAlert>
          ) : (
            <p className="text-sm text-muted-foreground">AI analysis isn't available yet. The score and answers are complete without it.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
