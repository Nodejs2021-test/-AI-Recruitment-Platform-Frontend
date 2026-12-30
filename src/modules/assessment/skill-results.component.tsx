export interface SkillResult {
  skill: string;
  correct: number | null;
  total: number;
  rating: number | null;
  cvRating: number | null;
}

/** Test result of each skill beside the rating it had before the test. */
export function SkillResults({ results }: { results: SkillResult[] }) {
  return (
    <ul className="divide-y divide-border rounded-xl border text-left" aria-label="Results by skill">
      {results.map(({ skill, correct, total, cvRating }) => (
        <li key={skill} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
          <span className="min-w-0 break-words font-bold text-foreground">{skill}</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className={total ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
              {total ? `${correct} of ${total} correct` : 'Not tested'}
            </span>
            <span className="text-muted-foreground">{cvRating ? `Rated ${cvRating}/10 before the test` : 'Not rated before the test'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
