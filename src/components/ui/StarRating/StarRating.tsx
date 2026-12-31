import { Star } from 'lucide-react';
import { MAX_STARS } from '@/utils/star-rating.js';

const STARS = Array.from({ length: MAX_STARS }, (_, index) => index + 1);
const colour = (filled: boolean) => (filled ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/50');

/** Shows a rating in stars. */
export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} of ${MAX_STARS} stars`} className="inline-flex shrink-0 items-center gap-0.5 align-middle">
      {STARS.map((star) => <Star key={star} aria-hidden="true" className={`h-4 w-4 ${colour(star <= value)}`} />)}
    </span>
  );
}

/** Lets the user give 1 to 5 stars. Choosing the current rating again clears it. */
export function StarRating({ label, value, onChange }: { label: string; value: number; onChange: (stars: number) => void }) {
  return (
    <div className="flex items-center" role="group" aria-label={`Rate ${label}`}>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star === value ? 0 : star)}
          aria-label={`${star} of ${MAX_STARS} stars`}
          aria-pressed={star === value}
          className="flex h-11 w-9 items-center justify-center rounded-md transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-11"
        >
          <Star aria-hidden="true" className={`h-6 w-6 transition-colors ${colour(star <= value)} ${star > value ? 'hover:text-yellow-500' : ''}`} />
        </button>
      ))}
    </div>
  );
}
