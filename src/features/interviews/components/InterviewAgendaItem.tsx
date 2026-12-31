import { StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { InterviewFacts } from '@/features/interviews/components/InterviewFacts.js';
import { InterviewRequestActions } from '@/features/interviews/components/InterviewRequestActions.js';
import { INTERVIEW_STATUSES } from '@/utils/constants.js';

interface InterviewAgendaItemProps {
  interview: any;
  /** Other interviews of the same candidate. */
  otherRounds: any[];
  onOpen: () => void;
}

export function InterviewAgendaItem({ interview, otherRounds, onOpen }: InterviewAgendaItemProps) {
  const { user } = useAuth();
  return (
    <li className="space-y-3 p-4">
      <InterviewFacts interview={interview} />
      <Button size="sm" variant="outline" onClick={onOpen}>{interview.evaluationReport ? 'View details and AI report' : 'View details'}</Button>
      {interview.availabilityNote && <p className="text-sm text-amber-800">{interview.availabilityNote}</p>}
      <InterviewRequestActions interview={interview} user={user} />
      {otherRounds.length > 0 && (
        <div className="space-y-1.5 border-t pt-3">
          <p className="text-xs text-muted-foreground">Other rounds for this candidate</p>
          <div className="flex flex-wrap gap-1.5">
            {otherRounds.map((round) => (
              <StatusBadge key={round.id} type="interview" status={round.status} text={`${round.interviewRound || 'Technical'}: ${INTERVIEW_STATUSES[round.status]?.label ?? round.status}`} />
            ))}
          </div>
        </div>
      )}
    </li>
  );
}
