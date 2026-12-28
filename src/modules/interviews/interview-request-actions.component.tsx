import { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/Button/index.js';
import { Card, CardContent } from '@/components/ui/Card/index.js';
import { Label } from '@/components/ui/Label/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select/index.js';
import {
  useAcceptInterviewAlternativeMutation,
  useCancelInterviewMutation,
  useConfirmInterviewMutation,
  useGetApplicantSlotsQuery,
  useRespondToInterviewRequestMutation,
  useSuggestInterviewAlternativeMutation,
} from './interviews.api.js';
import { formatInterviewStart, formatTimeZone, getBrowserTimeZone, isFutureInterviewSlot } from './interview-time.js';
import type { User } from '@/app/providers/AuthProvider.js';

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

  const handleDecision = async (decision: 'ACCEPT' | 'REJECT') => {
    try {
      await respond({ id: interview.id, decision }).unwrap();
      toast.success(decision === 'ACCEPT' ? 'Interview accepted. The slot is now reserved.' : 'Interview request declined.');
    } catch (error: any) {
      toast.error(error.data?.detail || error.data?.error || 'Unable to update the interview request.');
    }
  };

  const handleAlternative = async () => {
    if (!selectedSlot) {
      toast.error('Select a future time submitted by the candidate.');
      return;
    }
    try {
      await suggest({
        id: interview.id,
        date: selectedSlot.date,
        timeSlot: selectedSlot.timeSlot,
        timeZone: selectedSlot.timeZone || getBrowserTimeZone(),
      }).unwrap();
      setSelectedSlotId('');
      toast.success('Alternative time sent to the recruiter for review.');
    } catch (error: any) {
      toast.error(error.data?.detail || error.data?.error || 'Unable to suggest this alternative time.');
    }
  };

  const handleAcceptAlternative = async () => {
    try {
      await acceptAlternative(interview.id).unwrap();
      toast.success('Alternative accepted and interview rescheduled.');
    } catch (error: any) {
      toast.error(error.data?.detail || error.data?.error || 'Unable to accept the alternative time.');
    }
  };

  const handleConfirm = async () => {
    try {
      await confirm(interview.id).unwrap();
      toast.success('Interview confirmed and candidate notified.');
    } catch (error: any) {
      toast.error(error.data?.detail || error.data?.error || 'Unable to confirm this interview.');
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this interview request? The candidate will be notified and the slot released.')) return;
    try {
      await cancel(interview.id).unwrap();
      toast.success('Interview cancelled and the candidate was notified.');
    } catch (error: any) {
      toast.error(error.data?.detail || error.data?.error || 'Unable to cancel this interview.');
    }
  };

  const canCancel = isRecruiter && [
    'PENDING_APPROVAL', 'ACCEPTED', 'UNAVAILABLE', 'REJECTED',
    'ALTERNATIVE_TIME_SUGGESTED', 'RESCHEDULED', 'CONFIRMED', 'SCHEDULED',
  ].includes(interview.status);

  if ((!isInterviewer && !isRecruiter) || (
    !isPending &&
    interview.status !== 'UNAVAILABLE' &&
    interview.status !== 'REJECTED' &&
    interview.status !== 'ALTERNATIVE_TIME_SUGGESTED' &&
    interview.status !== 'ACCEPTED' &&
    !canCancel
  )) return null;

  return (
    <Card className="border-primary/20 bg-primary/[0.025]">
      <CardContent className="p-4 space-y-3">
        {isInterviewer && isPending && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={isResponding} onClick={() => handleDecision('ACCEPT')}>
              Accept request
            </Button>
            <Button size="sm" variant="outline" disabled={isResponding} onClick={() => handleDecision('REJECT')}>
              Decline
            </Button>
          </div>
        )}

        {canSuggest && (
          <div className="space-y-2 border-t pt-3">
            <div>
              <p className="text-sm font-medium">Suggest another candidate-submitted time</p>
              <p className="text-xs text-muted-foreground">
                Times are shown in your browser timezone ({getBrowserTimeZone()}).
              </p>
            </div>
            {alternativeSlots.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                The candidate has no other future availability. Ask them to submit another slot first.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 space-y-1">
                  <Label htmlFor={`alternative-${interview.id}`}>Alternative time</Label>
                  <Select value={selectedSlotId} onValueChange={setSelectedSlotId}>
                    <SelectTrigger id={`alternative-${interview.id}`}>
                      <SelectValue placeholder="Choose an available slot" />
                    </SelectTrigger>
                    <SelectContent>
                      {alternativeSlots.map((slot) => (
                        <SelectItem key={slot.id} value={String(slot.id)}>
                          {formatInterviewStart(slot.startAt, slot.date, slot.timeSlot)} · {formatTimeZone(slot.timeZone, slot.startAt)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button className="sm:mt-6" variant="outline" disabled={!selectedSlot || isSuggesting} onClick={handleAlternative}>
                  {isSuggesting ? 'Sending...' : 'Suggest alternative'}
                </Button>
              </div>
            )}
          </div>
        )}

        {interview.status === 'ALTERNATIVE_TIME_SUGGESTED' && isRecruiter && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Interviewer suggested an alternative</p>
              <p className="text-sm text-muted-foreground">
                {formatInterviewStart(interview.proposedStartAt, interview.proposedDate, interview.proposedTimeSlot)}
                {' · '}{formatTimeZone(interview.proposedTimeZone, interview.proposedStartAt)}
              </p>
            </div>
            <Button size="sm" disabled={isAcceptingAlternative} onClick={handleAcceptAlternative}>
              {isAcceptingAlternative ? 'Rescheduling...' : 'Accept alternative'}
            </Button>
          </div>
        )}

        {interview.status === 'ACCEPTED' && isRecruiter && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Interviewer accepted. Confirm to notify the candidate.</p>
            <Button size="sm" disabled={isConfirming} onClick={handleConfirm}>
              {isConfirming ? 'Confirming...' : 'Confirm interview'}
            </Button>
          </div>
        )}
        {canCancel && (
          <div className="flex justify-end border-t pt-3">
            <Button size="sm" variant="outline" disabled={isCancelling} onClick={handleCancel}>
              {isCancelling ? 'Cancelling...' : 'Cancel interview'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
