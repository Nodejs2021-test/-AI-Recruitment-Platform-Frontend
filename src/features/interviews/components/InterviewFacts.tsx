import { StatusBadge } from '@/components/common/Badge.js';
import { formatInterviewStart, formatTimeZone } from '@/features/interviews/utils/interviewTime.js';

/** Who is interviewed, when, by whom, and the current status. */
export function InterviewFacts({ interview }: { interview: any }) {
  const candidate = interview.application?.candidate?.user;
  const facts = [
    ['Time', `${formatInterviewStart(interview.startAt, interview.date, interview.timeSlot)} (${formatTimeZone(interview.timeZone, interview.startAt)})`],
    ['Round', interview.interviewRound || 'Technical Interview'],
    ['Interviewer', interview.interviewerName || 'Assigned HR'],
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{candidate?.fullName || 'Candidate'}</h3>
          <p className="truncate text-xs text-muted-foreground">{candidate?.email || 'No email'}</p>
        </div>
        <StatusBadge type="interview" status={interview.status} />
      </div>
      <dl className="space-y-1 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="flex gap-2"><dt className="w-20 shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 break-words">{value}</dd></div>
        ))}
      </dl>
    </div>
  );
}
