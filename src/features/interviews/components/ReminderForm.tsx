import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Field, Input, Textarea } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { useSendReminderMutation } from '@/features/interviews/services/interviewsApi.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const defaultMessage = (interview: any) => `Dear ${interview.application?.candidate?.user?.fullName || 'Candidate'},

This is a reminder for your upcoming ${interview.interviewRound || 'interview'} for the ${interview.application?.job?.title || 'Job'} position.

We look forward to speaking with you!`;

export function ReminderForm({ interview }: { interview: any }) {
  const [sendReminder, { isLoading }] = useSendReminderMutation();
  const [form, setForm] = useState(() => ({
    interviewRound: interview.interviewRound || 'Technical Interview',
    interviewMode: interview.interviewMode || 'Online',
    location: (interview.interviewMode === 'Offline' && interview.venue) || interview.meetingLink || '',
    customMessage: defaultMessage(interview),
  }));
  const set = (change: Partial<typeof form>) => setForm((current) => ({ ...current, ...change }));
  const isOnline = form.interviewMode === 'Online';

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const { location, ...values } = form;
    try {
      const result = await sendReminder({
        id: interview.id,
        ...values,
        ...(isOnline ? { meetingLink: location } : { venue: location }),
        additionalInstructions: interview.additionalInstructions || '',
      }).unwrap();
      if (result.log?.status === 'FAILED') toast.error('The reminder email could not be sent. Check the email settings, then try again.');
      else toast.success('Reminder sent.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to process reminder'));
    }
  };

  return (
    <form onSubmit={send} className="space-y-4 border-t pt-4">
      <h4 className="text-sm font-semibold">Send a reminder</h4>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Interview Round" htmlFor="reminder-round"><Input id="reminder-round" value={form.interviewRound} onChange={(event) => set({ interviewRound: event.target.value })} /></Field>
        <Field label="Mode" htmlFor="reminder-mode">
          <Select value={form.interviewMode} onValueChange={(interviewMode) => set({ interviewMode })}>
            <SelectTrigger id="reminder-mode"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Online">Online</SelectItem>
              <SelectItem value="Offline">Offline</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label={isOnline ? 'Meeting link' : 'Location'} htmlFor="reminder-location">
        <Input id="reminder-location" value={form.location} placeholder={isOnline ? 'https://meet.google.com/...' : 'Office address and room'} onChange={(event) => set({ location: event.target.value })} />
      </Field>
      <Field label="Message" htmlFor="reminder-message">
        <Textarea id="reminder-message" rows={5} value={form.customMessage} onChange={(event) => set({ customMessage: event.target.value })} />
      </Field>
      <Button type="submit" isLoading={isLoading}>Send reminder email</Button>
    </form>
  );
}
