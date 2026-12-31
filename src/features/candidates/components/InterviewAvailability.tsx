import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Mail, Video } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card.js';
import { EmptyState } from '@/components/common/EmptyState.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { AvailabilityForm } from '@/features/candidates/components/AvailabilityForm.js';
import { useSubmitAvailability } from '@/features/candidates/hooks/useSubmitAvailability.js';
import type { Application } from '@/features/candidates/types/application.js';
import { useGetInterviewSlotsQuery } from '@/features/interviews/services/interviewsApi.js';
import { formatCalendarDate, formatTimeZone, getBrowserTimeZone, getInterviewPhase } from '@/features/interviews/utils/interviewTime.js';
import { APPLICATION_STATUSES, type Tone } from '@/utils/constants.js';

const SLOT_STATUSES: Record<string, { label: string; tone: Tone }> = {
  BOOKED: { label: 'Booked', tone: 'success' },
  PENDING_APPROVAL: { label: 'Awaiting interviewer', tone: 'warning' },
  ALTERNATIVE_TIME_REQUIRED: { label: 'Alternative time required', tone: 'warning' },
};

function ConfirmedInterview({ app, date, timeSlot }: { app: Application; date?: string; timeSlot?: string }) {
  const navigate = useNavigate();
  const phase = getInterviewPhase(app.interviews?.[0]);
  const rows = [
    { icon: Calendar, label: 'Interview date', value: date && formatCalendarDate(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) },
    { icon: Clock, label: 'Time slot', value: timeSlot },
    { icon: Mail, label: 'Meeting link', value: 'Sent to your email' },
  ];

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg">Interview confirmed</CardTitle>
        <CardDescription>
          HR has scheduled your interview for the <span className="font-medium text-foreground">{app.job?.title}</span> position.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="divide-y rounded-lg border">
          {rows.filter((row) => row.value).map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <dt className="flex items-center gap-2 text-muted-foreground"><Icon aria-hidden="true" className="h-4 w-4" /> {label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {phase === 'passed' ? (
          <Alert variant="warning">The interview time slot has passed. Please contact HR to reschedule.</Alert>
        ) : (
          <>
            <Alert variant="info">
              Your interview slot is locked. If you need to reschedule, please contact HR directly.
              {phase === 'upcoming' && ' The interview opens only during the scheduled date and time slot.'}
            </Alert>
            <Button className="w-full" onClick={() => navigate(`/interview/${app.id}`)} disabled={phase !== 'open'}><Video /> Start video interview</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AvailabilityEditor({ app, slots }: { app: Application; slots: any[] }) {
  const { submit, isSubmitting } = useSubmitAvailability();
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Provide Availability</CardTitle>
          <CardDescription>
            Select future dates and times for the <span className="font-medium text-foreground">{app.job?.title}</span> interview. Times use {getBrowserTimeZone()}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AvailabilityForm key={app.id} id={`scheduler-${app.id}`} isSubmitting={isSubmitting} onSubmit={submit} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Submitted slots</h2>
        {slots.length === 0 ? (
          <EmptyState icon={Calendar} title="No slots submitted yet">Add your available dates and times and submit them to HR.</EmptyState>
        ) : (
          <>
            <Alert variant="info">Your availability has been submitted. HR will confirm a slot.</Alert>
            <ul className="divide-y rounded-lg border bg-card">
              {slots.map((slot) => {
                const status = SLOT_STATUSES[slot.status];
                return (
                  <li key={slot.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{formatCalendarDate(slot.date, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                      <p className="text-sm text-muted-foreground">{slot.timeSlot} · {formatTimeZone(slot.timeZone)}</p>
                    </div>
                    <Badge variant={status?.tone ?? 'info'}>{status?.label ?? 'Available'}</Badge>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

interface InterviewAvailabilityProps {
  /** Applications that are shortlisted or have an interview. */
  applications: Application[];
  selectedId: string | null;
  onSelect: (applicationId: string) => void;
}

export function InterviewAvailability({ applications, selectedId, onSelect }: InterviewAvailabilityProps) {
  const { data: slots = [] } = useGetInterviewSlotsQuery();
  const app = applications.find(({ id }) => String(id) === selectedId) ?? applications[0];
  if (!app) return null;

  const booked = app.interviews?.[0] ?? slots.find((slot) => slot.status === 'BOOKED');

  return (
    <div className="space-y-6">
      {applications.length > 1 && (
        <Card className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <label htmlFor="availability-application" className="text-sm font-medium">Job application</label>
          <Select value={String(app.id)} onValueChange={onSelect}>
            <SelectTrigger id="availability-application" className="w-full sm:w-[320px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {applications.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>{item.job?.title} ({APPLICATION_STATUSES[item.status]?.label})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Card>
      )}
      {app.status === 'INTERVIEW_SCHEDULED' && booked
        ? <ConfirmedInterview app={app} date={booked.date} timeSlot={booked.timeSlot} />
        : <AvailabilityEditor app={app} slots={slots} />}
    </div>
  );
}
