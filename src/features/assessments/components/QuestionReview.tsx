import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { Badge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import type { Tone } from '@/utils/constants.js';
import { cn, parseList } from '@/utils/helpers.js';

type Result = 'correct' | 'incorrect' | 'unanswered';

const RESULTS: Record<Result, { label: string; tone: Tone; pill: string }> = {
  correct: { label: 'Correct', tone: 'success', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  incorrect: { label: 'Incorrect', tone: 'danger', pill: 'border-red-200 bg-red-50 text-red-700' },
  unanswered: { label: 'Unanswered', tone: 'warning', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
};

const getResult = (question: any): Result => (question.isCorrect ? 'correct' : question.isUnanswered ? 'unanswered' : 'incorrect');
const isSame = (a: string, b?: string) => a.trim().toLowerCase() === b?.trim().toLowerCase();

function AnswerOption({ option, question }: { option: string; question: any }) {
  const isCorrect = isSame(option, question.correctAnswer);
  const isWrongChoice = !isCorrect && isSame(option, question.selectedAnswer);
  return (
    <li className={cn('flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm', isCorrect && RESULTS.correct.pill, isWrongChoice && RESULTS.incorrect.pill)}>
      <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center">
        {isCorrect ? <Check className="h-4 w-4" /> : isWrongChoice ? <X className="h-4 w-4" /> : <span className="h-3 w-3 rounded-full border" />}
      </span>
      <span className="min-w-0 flex-1 break-words">{option}</span>
      {(isCorrect || isWrongChoice) && <span className="text-xs font-medium">{isCorrect ? 'Correct answer' : 'Your answer'}</span>}
    </li>
  );
}

/** Goes through the questions of a finished test, one at a time. */
export function QuestionReview({ questions }: { questions: any[] }) {
  const [filter, setFilter] = useState<Result | 'all'>('all');
  const [index, setIndex] = useState(0);

  const shown = questions.map((question, position) => ({ question, position })).filter(({ question }) => filter === 'all' || getResult(question) === filter);
  const current = shown[Math.min(index, shown.length - 1)];
  const currentIndex = shown.indexOf(current);
  const count = (result: Result) => questions.filter((question) => getResult(question) === result).length;
  const filters = [
    { key: 'all' as const, label: `All (${questions.length})` },
    ...(Object.keys(RESULTS) as Result[]).filter((key) => key !== 'unanswered' || count(key) > 0).map((key) => ({ key, label: `${RESULTS[key].label} (${count(key)})` })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter questions">
        {filters.map(({ key, label }) => (
          <Button key={key} size="sm" variant={filter === key ? 'secondary' : 'ghost'} aria-pressed={filter === key} onClick={() => { setFilter(key); setIndex(0); }}>{label}</Button>
        ))}
      </div>

      {!current ? (
        <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">No questions match this filter.</p>
      ) : (
        <Card className="space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap gap-1.5">
            {shown.map(({ question, position }, shownIndex) => (
              <button
                key={question.id ?? position}
                type="button"
                aria-label={`Question ${position + 1}, ${RESULTS[getResult(question)].label}`}
                aria-current={shownIndex === currentIndex}
                onClick={() => setIndex(shownIndex)}
                className={cn('h-8 min-w-8 rounded-md border px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', RESULTS[getResult(question)].pill, shownIndex === currentIndex && 'ring-2 ring-primary')}
              >
                {position + 1}
              </button>
            ))}
          </div>

          <div className="flex items-start justify-between gap-3 border-t pt-4">
            <div className="min-w-0 space-y-1.5">
              <p className="text-xs text-muted-foreground">Question {current.position + 1} · {current.question.skill} · Level {current.question.difficulty}</p>
              <p className="break-words text-base font-medium leading-relaxed">{current.question.questionText}</p>
            </div>
            <Badge variant={RESULTS[getResult(current.question)].tone} className="shrink-0">{RESULTS[getResult(current.question)].label}</Badge>
          </div>
          <ul className="space-y-2">
            {(parseList(current.question.options) ?? []).map((option) => <AnswerOption key={option} option={option} question={current.question} />)}
          </ul>
          {current.question.explanation && (
            <div className="rounded-md bg-muted p-3 text-sm leading-relaxed"><p className="font-medium">Explanation</p><p className="text-muted-foreground">{current.question.explanation}</p></div>
          )}
          <div className="flex items-center justify-between gap-2 border-t pt-4">
            <Button variant="outline" size="sm" onClick={() => setIndex(currentIndex - 1)} disabled={currentIndex === 0}><ArrowLeft /> Previous</Button>
            <span className="text-sm tabular-nums text-muted-foreground">{currentIndex + 1} / {shown.length}</span>
            <Button variant="outline" size="sm" onClick={() => setIndex(currentIndex + 1)} disabled={currentIndex === shown.length - 1}>Next <ArrowRight /></Button>
          </div>
        </Card>
      )}
    </div>
  );
}
