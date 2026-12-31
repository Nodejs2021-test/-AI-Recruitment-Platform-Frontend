import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2, RotateCcw, Timer } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Progress } from '@/components/common/Loader.js';
import { ResultScreen } from '@/components/common/ResultScreen.js';
import { SkillResults } from '@/features/assessments/components/SkillResults.js';
import { Whiteboard, type WhiteboardData } from '@/features/assessments/components/Whiteboard.js';
import { useAssessment } from '@/features/assessments/hooks/useAssessment.js';
import { cn, parseList } from '@/utils/helpers.js';

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');

export function AssessmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const applicationId = id ? parseInt(id, 10) : null;
  const test = useAssessment(applicationId);
  const [notes, setNotes] = useState<Record<number, WhiteboardData>>({});
  const { currentQuestion: question, currentIndex, totalQuestions } = test;
  const goToDashboard = () => navigate('/candidate-dashboard');

  if (test.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div role="status" aria-busy="true" className="flex max-w-md flex-col items-center gap-3 p-6 text-center">
          <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin text-primary motion-reduce:animate-none" />
          <h1 className="text-xl font-semibold">Preparing your assessment</h1>
          <p className="text-sm text-muted-foreground">New questions are written for every candidate, which can take a minute or two. Please keep this page open.</p>
          <p className="text-sm font-medium">The timer starts when your questions are ready.</p>
        </div>
      </main>
    );
  }

  if (test.finished) {
    return (
      <ResultScreen title="Test Completed Successfully" action={<Button onClick={goToDashboard}>Return to Dashboard</Button>}>
        <p>Thank you for completing the test. Your answers were sent to the recruitment team, who will get back to you.</p>
        {test.skillResults.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Your results by skill</h2>
            <SkillResults results={test.skillResults} />
          </div>
        )}
      </ResultScreen>
    );
  }

  if (test.errorMsg) {
    return (
      <main className="mx-auto min-h-screen max-w-xl space-y-4 p-6 pt-16">
        <h1 className="text-xl font-semibold">Your assessment could not start</h1>
        <Alert variant="destructive">{test.errorMsg}</Alert>
        {test.generationFailed && <p className="text-sm text-muted-foreground">Your assessment has not started and no attempt was used.</p>}
        <div className="flex flex-wrap gap-3">
          {applicationId && <Button onClick={test.reload}><RotateCcw /> Try again</Button>}
          <Button variant="outline" onClick={goToDashboard}>Go Back</Button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground">
      <header className="sticky top-0 z-40 border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-base font-semibold">Skills assessment</h1>
            <p className="truncate text-sm text-muted-foreground">{question?.skill} · Question {currentIndex + 1} of {totalQuestions}</p>
          </div>
          <div className="flex shrink-0 items-center gap-4 text-right tabular-nums">
            {test.isLogicalQuestion && <div><p className="text-xs text-muted-foreground">This question</p><p className="text-sm font-semibold">{formatTime(test.logicalTimer)}</p></div>}
            <div className="flex items-center gap-1.5 text-base font-semibold"><Timer aria-hidden="true" className="h-4 w-4 text-muted-foreground" /><span aria-label="Time left">{formatTime(test.timeLeft)}</span></div>
          </div>
        </div>
        <Progress value={((currentIndex + 1) / totalQuestions) * 100} className="h-1 rounded-none" />
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
        <Card className="space-y-6 p-5 sm:p-8">
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">Level: {question?.difficulty}{test.isLogicalQuestion && ' · Logical problem'}</p>
            <h2 id="question-text" className="break-words text-lg font-semibold leading-relaxed sm:text-xl">{question?.questionText}</h2>
          </div>

          <div className="space-y-3" role="radiogroup" aria-labelledby="question-text">
            {(parseList(question?.options) ?? []).map((option) => {
              const isSelected = test.selectedOption.trim() === option.trim();
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={test.submitting}
                  onClick={() => test.selectOption(option)}
                  className={cn(
                    'flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base',
                    isSelected ? 'border-primary bg-primary/5' : 'hover:border-primary/40 hover:bg-muted/50',
                  )}
                >
                  <span aria-hidden="true" className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', isSelected ? 'border-primary' : 'border-muted-foreground/50')}>
                    {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 break-words">{option}</span>
                </button>
              );
            })}
          </div>

          {test.isLogicalQuestion && question && (
            <Whiteboard key={question.id} initial={notes[question.id]} onChange={(data) => setNotes((current) => ({ ...current, [question.id]: data }))} />
          )}

          {(test.unsavedCount > 0 || test.submitError) && (
            <Alert variant="destructive">
              <p>{test.submitError || `${test.unsavedCount} ${test.unsavedCount === 1 ? 'answer is' : 'answers are'} not saved yet.`}</p>
              <div className="mt-2 flex gap-2">
                {test.unsavedCount > 0 && <Button size="sm" variant="outline" disabled={test.submitting} isLoading={test.retrying} onClick={() => void test.retryUnsavedAnswers()}>Save again</Button>}
                {test.submitError && test.timeLeft === 0 && <Button size="sm" isLoading={test.submitting} onClick={() => void test.submitExam(true)}>Submit again</Button>}
              </div>
            </Alert>
          )}

          <div className="flex items-center justify-between gap-3 border-t pt-6">
            <Button variant="outline" size="lg" onClick={() => test.setCurrentIndex(currentIndex - 1)} disabled={currentIndex === 0}><ArrowLeft /> Previous</Button>
            {!test.isLastLoaded ? (
              <Button size="lg" onClick={() => test.setCurrentIndex(currentIndex + 1)} disabled={!test.selectedOption}>Confirm & Next <ArrowRight /></Button>
            ) : test.allLoaded ? (
              <Button size="lg" onClick={() => void test.submitExam()} isLoading={test.submitting}>Submit Assessment</Button>
            ) : (
              // Only a test started by an earlier version can still lack questions.
              <Button size="lg" onClick={test.reload}>Load remaining questions</Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
