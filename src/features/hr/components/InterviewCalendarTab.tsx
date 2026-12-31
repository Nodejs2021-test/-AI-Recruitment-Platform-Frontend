import { useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import { Card } from '@/components/common/Card.js';
import { InterviewAgendaItem } from '@/features/interviews/components/InterviewAgendaItem.js';
import { InterviewCalendar } from '@/features/interviews/components/InterviewCalendar.js';
import { InterviewDetailsModal } from '@/features/interviews/components/InterviewDetailsModal.js';
import { useGetScheduledInterviewsQuery } from '@/features/interviews/services/interviewsApi.js';
import { getInterviewDay, getLocalDateInputValue } from '@/features/interviews/utils/interviewTime.js';

export interface CalendarDates {
  month: Date;
  selected: Date;
}

interface InterviewCalendarTabProps {
  dates: CalendarDates;
  onDatesChange: (dates: CalendarDates) => void;
}

const candidateEmail = (interview: any) => interview.application?.candidate?.user?.email;

export function InterviewCalendarTab({ dates, onDatesChange }: InterviewCalendarTabProps) {
  const { data: interviews = [] } = useGetScheduledInterviewsQuery();
  const [openInterview, setOpenInterview] = useState<any | null>(null);

  const interviewsByDay = useMemo(() => {
    const byDay: Record<string, any[]> = {};
    interviews.forEach((interview) => (byDay[getInterviewDay(interview)] ??= []).push(interview));
    return byDay;
  }, [interviews]);

  const selectedDay = getLocalDateInputValue(dates.selected);
  const agenda = interviewsByDay[selectedDay] || [];
  const agendaTitle = selectedDay === getLocalDateInputValue()
    ? 'Today'
    : dates.selected.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <InterviewCalendar
          month={dates.month}
          onMonthChange={(month) => onDatesChange({ ...dates, month })}
          selectedDate={dates.selected}
          onSelectDate={(selected) => onDatesChange({ ...dates, selected })}
          interviewsByDay={interviewsByDay}
          onOpenInterview={setOpenInterview}
        />
      </div>
      <Card className="lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-base font-semibold">{agendaTitle}</h2>
          <span className="text-sm text-muted-foreground">{`${agenda.length} interview${agenda.length === 1 ? '' : 's'}`}</span>
        </div>
        {agenda.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            <Calendar aria-hidden="true" className="mx-auto mb-2 h-6 w-6" />
            No interviews on this date. Select another day in the calendar.
          </div>
        ) : (
          <ul className="divide-y">
            {agenda.map((interview) => (
              <InterviewAgendaItem
                key={interview.id}
                interview={interview}
                otherRounds={interviews.filter((other) => other.id !== interview.id && candidateEmail(other) === candidateEmail(interview))}
                onOpen={() => setOpenInterview(interview)}
              />
            ))}
          </ul>
        )}
      </Card>
      {openInterview && (
        <InterviewDetailsModal
          key={openInterview.id}
          interview={interviews.find((interview) => interview.id === openInterview.id) ?? openInterview}
          onClose={() => setOpenInterview(null)}
        />
      )}
    </div>
  );
}
