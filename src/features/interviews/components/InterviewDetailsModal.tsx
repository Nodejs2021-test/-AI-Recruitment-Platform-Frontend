import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { InterviewFacts } from '@/features/interviews/components/InterviewFacts.js';
import { InterviewReport } from '@/features/interviews/components/InterviewReport.js';
import { ReminderForm } from '@/features/interviews/components/ReminderForm.js';
import { useGetReminderLogsQuery } from '@/features/interviews/services/interviewsApi.js';

// A reminder only makes sense for an interview that is still going to happen.
const REMINDABLE_STATUSES = ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'];

/** Give it a key per interview, so the reminder form starts fresh. */
export function InterviewDetailsModal({ interview, onClose }: { interview: any; onClose: () => void }) {
  const { data: logs = [] } = useGetReminderLogsQuery(interview.id);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Interview details</DialogTitle>
        </DialogHeader>
        <InterviewFacts interview={interview} />
        <InterviewReport interview={interview} />
        {REMINDABLE_STATUSES.includes(interview.status) && <ReminderForm interview={interview} />}
        <section className="space-y-2 border-t pt-4">
          <h4 className="text-sm font-semibold">Reminders sent</h4>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reminder emails sent yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {logs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="break-words">{log.subject}</p>
                    <p className="text-xs text-muted-foreground">{new Date(log.sentAt).toLocaleString()}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{log.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
