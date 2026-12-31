import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Field, Input } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { useBookInterviewMutation, useGetApplicantSlotsQuery } from '@/features/interviews/services/interviewsApi.js';
import { formatInterviewStart, formatTimeZone } from '@/features/interviews/utils/interviewTime.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const SLOT_STATUSES: Record<string, string> = { AVAILABLE: 'Available', PENDING_APPROVAL: 'Awaiting approval', BOOKED: 'Booked' };

/** Lets HR pick one of the candidate's times and ask an interviewer to approve it. */
export function ScheduleInterviewForm({ applicationId, candidateId }: { applicationId: number; candidateId: number }) {
  const { data: slots = [] } = useGetApplicantSlotsQuery(candidateId);
  const [bookInterview, { isLoading }] = useBookInterviewMutation();
  const [slotId, setSlotId] = useState('');
  const [form, setForm] = useState({ interviewerEmail: '', interviewerName: '', meetingLink: '' });
  const values = { interviewerName: form.interviewerName.trim(), interviewerEmail: form.interviewerEmail.trim().toLowerCase(), meetingLink: form.meetingLink.trim() };
  const isComplete = Boolean(slotId) && Object.values(values).every(Boolean);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.interviewerEmail)) {
      toast.error('Enter the email address used by the interviewer to sign in.');
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(values.meetingLink)) {
      toast.error('Enter a meeting link that starts with https://');
      return;
    }
    try {
      const result = await bookInterview({ applicationId, slotId: Number(slotId), ...values }).unwrap();
      if (result.interview?.status === 'UNAVAILABLE') toast.warning('Interviewer is unavailable at that time. The request is available for an alternative time.');
      else toast.success('Interview request sent to the interviewer for approval.');
      setSlotId('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to schedule interview'));
    }
  };

  const text = (field: keyof typeof form, id: string, label: string, placeholder: string, type = 'text', hint?: string) => (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input id={id} type={type} placeholder={placeholder} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />
    </Field>
  );

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Candidate Availability Slots</h3>
        <p className="text-sm text-muted-foreground">Choose one of the candidate's future times and an existing HR account. The interviewer must approve before you can confirm.</p>
      </div>
      {slots.length === 0 ? <Alert>The candidate has not submitted any available times yet.</Alert> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Available time" htmlFor="slot">
            <Select value={slotId} onValueChange={setSlotId}>
              <SelectTrigger id="slot"><SelectValue placeholder="Choose a time" /></SelectTrigger>
              <SelectContent>
                {slots.map((slot) => (
                  <SelectItem key={slot.id} value={String(slot.id)} disabled={slot.status !== 'AVAILABLE'}>
                    {formatInterviewStart(slot.startAt, slot.date, slot.timeSlot)} · {formatTimeZone(slot.timeZone, slot.startAt)} ({SLOT_STATUSES[slot.status] ?? slot.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {text('interviewerEmail', 'interviewer-email', 'Interviewer account email', 'interviewer@company.com', 'email', 'Must match an active HR or Admin account so only that interviewer can respond.')}
          {text('interviewerName', 'interviewer-name', 'Interviewer name', 'e.g. Sarah Jenkins')}
          {text('meetingLink', 'meeting-link', 'Meeting Link', 'https://meet.google.com/...', 'url')}
          <Button type="submit" disabled={!isComplete} isLoading={isLoading}>Request interviewer approval</Button>
        </form>
      )}
    </Card>
  );
}
