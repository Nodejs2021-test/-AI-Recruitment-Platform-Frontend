import { Card } from '@/components/common/Card.js';
import { TimelineStep } from '@/components/common/TimelineStep.js';
import { APPLICATION_FLOW } from '@/utils/constants.js';

const CLOSED = ['REJECTED', 'ASSESSMENT_FAILED'];

export function ApplicantTimeline({ app }: { app: any }) {
  const { status, score, recommendation, statusLogs = [] } = app;
  const isClosed = CLOSED.includes(status);
  // A closed application shows how far it got.
  const reached = isClosed
    ? Math.max(...statusLogs.map((log: any) => APPLICATION_FLOW.indexOf(log.newStatus)), score !== null ? APPLICATION_FLOW.indexOf('ASSESSMENT_COMPLETED') : 0)
    : APPLICATION_FLOW.indexOf(status);

  const steps = [
    { key: 'APPLIED', title: 'Application submitted', text: 'The candidate applied with a CV.' },
    { key: 'CV_ANALYZED', title: 'CV analysed', text: 'Skills and experience were read from the CV.' },
    { key: 'SKILL_RATED', title: 'Skills rated', text: 'The candidate rated their own skills from 1 to 5 stars.' },
    { key: 'ASSESSMENT_COMPLETED', title: 'Skills assessment', text: score !== null ? `Scored ${score}%. Recommendation: ${recommendation || 'none'}.` : 'Not completed.' },
    { key: 'SHORTLISTED', title: 'Shortlisted', text: 'The candidate was asked for interview times.' },
    { key: 'INTERVIEW_SCHEDULED', title: 'Interview confirmed', text: 'The interview time was confirmed.' },
  ];

  return (
    <Card className="p-5 sm:p-6">
      <ol>
        {steps.map(({ key, title, text }, index) => {
          const position = APPLICATION_FLOW.indexOf(key);
          const active = !isClosed && position === reached;
          const done = isClosed ? position <= reached : position < reached;
          return (
            <TimelineStep key={key} title={title} active={active} done={done} isLast={!isClosed && index === steps.length - 1}>
              {(active || done) && text}
            </TimelineStep>
          );
        })}
        {isClosed && <TimelineStep title="Application closed" active done={false} isLast />}
      </ol>
    </Card>
  );
}
