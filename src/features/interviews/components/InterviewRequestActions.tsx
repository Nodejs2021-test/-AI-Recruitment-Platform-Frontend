import { useState } from 'react';
import { toast } from 'react-toastify';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Field } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import {
  useAcceptInterviewAlternativeMutation,
  useCancelInterviewMutation,
  useConfirmInterviewMutation,
  useGetApplicantSlotsQuery,
  useRespondToInterviewRequestMutation,
  useSuggestInterviewAlternativeMutation,
} from '@/features/interviews/services/interviewsApi.js';
import { formatInterviewStart, formatTimeZone, getBrowserTimeZone, isFutureInterviewSlot } from '@/features/interviews/utils/interviewTime.js';
import type { User } from '@/types/common.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const CANCELLABLE = [
  'PENDING_APPROVAL', 'ACCEPTED', 'UNAVAILABLE', 'REJECTED',
  'ALTERNATIVE_TIME_SUGGESTED', 'RESCHEDULED', 'CONFIRMED', 'SCHEDULED',
];

interface InterviewRequest {
  id: number;
  status: string;
  interviewerEmail?: string;
  requestedById?: number;
  date: string;
  timeSlot: string;
  timeZone?: string;
  startAt?: string;
  proposedDate?: string;
  proposedTimeSlot?: string;
  proposedTimeZone?: string;
  proposedStartAt?: string;
  application?: {
    candidate?: { id?: number; user?: { fullName?: string } };
  };
}

interface InterviewRequestActionsProps {
  interview: InterviewRequest;
  user: User | null;
}

export function InterviewRequestActions({ interview, user }: InterviewRequestActionsProps) {
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const candidateId = interview.application?.candidate?.id || 0;
  const { data: candidateSlots = [] } = useGetApplicantSlotsQuery(candidateId, { skip: !candidateId });
  const [respond, { isLoading: isResponding }] = useRespondToInterviewRequestMutation();
  const [suggest, { isLoading: isSuggesting }] = useSuggestInterviewAlternativeMutation();
  const [acceptAlternative, { isLoading: isAcceptingAlternative }] = useAcceptInterviewAlternativeMutation();
  const [confirm, { isLoading: isConfirming }] = useConfirmInterviewMutation();
  const [cancel, { isLoading: isCancelling }] = useCancelInterviewMutation();

  const userEmail = user?.email?.toLowerCase();
  const isInterviewer = Boolean(userEmail && userEmail === interview.interviewerEmail?.toLowerCase());
  const isRecruiter = Boolean(user && (user.id === interview.requestedById || user.role === 'ADMIN'));
  const isPending = interview.status === 'PENDING_APPROVAL';
  const canSuggest = isInterviewer && ['PENDING_APPROVAL', 'UNAVAILABLE', 'REJECTED'].includes(interview.status);
  const alternativeSlots = candidateSlots.filter((slot) =>
    slot.status === 'AVAILABLE' && isFutureInterviewSlot(slot.date, slot.timeSlot, new Date(), slot.startAt)
  );
  const selectedSlot = alternativeSlots.find((slot) => String(slot.id) === selectedSlotId);

  const run = async (action: () => Promise<unknown>, success: string, failure: string) => {
    try {
      await action();
      toast.success(success);
    } catch (error) {
      toast.error(getApiErrorMessage(error, failure));
    }
  };

  const decide = (decision: 'ACCEPT' | 'REJECT') => run(
    () => respond({ id: interview.id, decision }).unwrap(),
    decision === 'ACCEPT' ? 'Interview accepted. The slot is now reserved.' : 'Interview request declined.',
    'Unable to update the interview request.',
  );

  const sendAlternative = () => selectedSlot && run(
    async () => {
      await suggest({ id: interview.id, date: selectedSlot.date, timeSlot: selectedSlot.timeSlot, timeZone: selectedSlot.timeZone || getBrowserTimeZone() }).unwrap();
      setSelectedSlotId('');
    },
    'Alternative time sent to the recruiter for review.',
    'Unable to suggest this alternative time.',
  );

  const cancelInterview = () => {
    if (!window.confirm('Cancel this interview request? The candidate will be notified and the slot released.')) return;
    void run(() => cancel(interview.id).unwrap(), 'Interview cancelled and the candidate was notified.', 'Unable to cancel this interview.');
  };

  const canCancel = isRecruiter && CANCELLABLE.includes(interview.status);
  const canAcceptAlternative = isRecruiter && interview.status === 'ALTERNATIVE_TIME_SUGGESTED';
  const canConfirm = isRecruiter && interview.status === 'ACCEPTED';
  if (!(isInterviewer && isPending) && !canSuggest && !canAcceptAlternative && !canConfirm && !canCancel) return null;

  return (
    <div className="space-y-3">
      {isInterviewer && isPending && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={isResponding} onClick={() => decide('ACCEPT')}>Accept request</Button>
          <Button size="sm" variant="outline" disabled={isResponding} onClick={() => decide('REJECT')}>Decline</Button>
        </div>
      )}

      {canSuggest && (alternativeSlots.length === 0 ? (
        <p className="text-sm text-muted-foreground">The candidate has no other future availability. Ask them to submit another slot first.</p>
      ) : (
        <div className="space-y-2">
          <Field label="Suggest another of the candidate's times" htmlFor={`alternative-${interview.id}`} hint={`Shown in your timezone (${getBrowserTimeZone()}).`}>
            <Select value={selectedSlotId} onValueChange={setSelectedSlotId}>
              <SelectTrigger id={`alternative-${interview.id}`}><SelectValue placeholder="Choose an available slot" /></SelectTrigger>
              <SelectContent>
                {alternativeSlots.map((slot) => (
                  <SelectItem key={slot.id} value={String(slot.id)}>{formatInterviewStart(slot.startAt, slot.date, slot.timeSlot)} · {formatTimeZone(slot.timeZone, slot.startAt)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Button size="sm" variant="outline" disabled={!selectedSlot} isLoading={isSuggesting} onClick={sendAlternative}>Suggest alternative</Button>
        </div>
      ))}

      {canAcceptAlternative && (
        <Alert variant="info" title="Interviewer suggested an alternative">
          {formatInterviewStart(interview.proposedStartAt, interview.proposedDate, interview.proposedTimeSlot)} · {formatTimeZone(interview.proposedTimeZone, interview.proposedStartAt)}
          <div className="mt-2"><Button size="sm" isLoading={isAcceptingAlternative} onClick={() => run(() => acceptAlternative(interview.id).unwrap(), 'Alternative accepted and interview rescheduled.', 'Unable to accept the alternative time.')}>Accept alternative</Button></div>
        </Alert>
      )}

      {canConfirm && (
        <Alert variant="info">
          Interviewer accepted. Confirm to notify the candidate.
          <div className="mt-2"><Button size="sm" isLoading={isConfirming} onClick={() => run(() => confirm(interview.id).unwrap(), 'Interview confirmed and candidate notified.', 'Unable to confirm this interview.')}>Confirm interview</Button></div>
        </Alert>
      )}

      {canCancel && <Button size="sm" variant="ghost" className="-ml-3 text-destructive hover:text-destructive" isLoading={isCancelling} onClick={cancelInterview}>Cancel interview</Button>}
    </div>
  );
}
