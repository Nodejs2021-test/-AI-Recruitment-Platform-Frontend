import { Stars } from '@/components/ui/StarRating/index.js';
import { toStars } from '@/utils/star-rating.js';

export interface SkillResult {
  skill: string;
  correct: number | null;
  total: number;
  rating: number | null;
  candidateRating: number | null;
}

/** Test result of each skill beside the candidate's own rating. */
export function SkillResults({ results }: { results: SkillResult[] }) {
  return (
    <ul className="divide-y divide-border rounded-xl border text-left" aria-label="Results by skill">
      {results.map(({ skill, correct, total, candidateRating }) => (
        <li key={skill} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
          <span className="min-w-0 break-words font-bold text-foreground">{skill}</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className={total ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
              {total ? `${correct} of ${total} correct` : 'Not tested'}
            </span>
            <span className="flex items-center gap-2 text-muted-foreground">
              {candidateRating ? <>Self-rating <Stars value={toStars(candidateRating)} /></> : 'No self-rating'}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
