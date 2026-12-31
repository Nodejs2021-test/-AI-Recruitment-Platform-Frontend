import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { addMonths, getMonthDays } from '@/features/interviews/utils/calendar.js';
import { getLocalDateInputValue } from '@/features/interviews/utils/interviewTime.js';
import { INTERVIEW_STATUSES } from '@/utils/constants.js';
import { cn } from '@/utils/helpers.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface InterviewCalendarProps {
  month: Date;
  onMonthChange: (month: Date) => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  interviewsByDay: Record<string, any[]>;
  onOpenInterview: (interview: any) => void;
}

export function InterviewCalendar({ month, onMonthChange, selectedDate, onSelectDate, interviewsByDay, onOpenInterview }: InterviewCalendarProps) {
  const today = getLocalDateInputValue();
  const selected = getLocalDateInputValue(selectedDate);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <h2 className="text-base font-semibold">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
        <div className="flex">
          <Button variant="ghost" size="icon" onClick={() => onMonthChange(addMonths(month, -1))} aria-label="Previous month"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" onClick={() => onMonthChange(addMonths(month, 1))} aria-label="Next month"><ChevronRight /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b bg-muted/40 py-2 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-px bg-border">
        {getMonthDays(month).map((date) => {
          const key = getLocalDateInputValue(date);
          const interviews = interviewsByDay[key] || [];
          return (
            <div
              key={key}
              onClick={() => onSelectDate(date)}
              className={cn(
                'min-h-[72px] min-w-0 cursor-pointer bg-card p-1 transition-colors hover:bg-muted sm:min-h-[104px] sm:p-2',
                date.getMonth() !== month.getMonth() && 'text-muted-foreground/60',
                key === selected && 'bg-blue-50 ring-1 ring-inset ring-primary/40',
              )}
            >
              <button
                type="button"
                aria-label={`${date.toLocaleDateString(undefined, { dateStyle: 'long' })}, ${interviews.length} interviews`}
                aria-pressed={key === selected}
                className={cn(
                  'mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  key === today && 'bg-primary text-primary-foreground',
                )}
              >
                {date.getDate()}
              </button>
              {interviews.length > 0 && <span aria-hidden="true" className="text-xs font-medium text-primary sm:hidden">{interviews.length}</span>}
              <div className="hidden max-h-[75px] space-y-1 overflow-y-auto sm:block">
                {interviews.map((interview) => {
                  const name = interview.application?.candidate?.user?.fullName || 'Candidate';
                  return (
                    <button
                      key={interview.id}
                      type="button"
                      title={`${name}: ${INTERVIEW_STATUSES[interview.status]?.label ?? interview.status}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenInterview(interview);
                      }}
                      className="block w-full rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <StatusBadge type="interview" status={interview.status} text={name} className="block truncate px-1" />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
