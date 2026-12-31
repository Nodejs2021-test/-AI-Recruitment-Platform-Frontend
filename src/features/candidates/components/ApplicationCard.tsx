import { useNavigate } from 'react-router-dom';
import { MessageSquareText, Play, Video } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Stars } from '@/components/common/StarRating.js';
import { TimelineStep } from '@/components/common/TimelineStep.js';
import { AvailabilityForm } from '@/features/candidates/components/AvailabilityForm.js';
import { useSubmitAvailability } from '@/features/candidates/hooks/useSubmitAvailability.js';
import type { Application } from '@/features/candidates/types/application.js';
import { formatInterviewStart, formatTimeZone, getBrowserTimeZone, getInterviewPhase } from '@/features/interviews/utils/interviewTime.js';
import { APPLICATION_FLOW } from '@/utils/constants.js';
import { toStars } from '@/utils/helpers.js';

// HR reviews an application after the assessment and again after the video interview.
const hasFinishedInterview = (app: Application) =>
  app.status === 'HR_REVIEW' && Boolean(app.interviews?.some((interview) => interview.status === 'COMPLETED'));

const getStep = (app: Application) =>
  hasFinishedInterview(app) ? APPLICATION_FLOW.indexOf('INTERVIEW_SCHEDULED') : Math.max(0, APPLICATION_FLOW.indexOf(app.status));

interface ApplicationCardProps {
  app: Application;
  cvAnalysisFailed: boolean;
  onRateSkills: (app: Application) => void;
  onViewFeedback: (app: Application) => void;
}

export function ApplicationCard({ app, cvAnalysisFailed, onRateSkills, onViewFeedback }: ApplicationCardProps) {
  const navigate = useNavigate();
  const availability = useSubmitAvailability();
  const step = getStep(app);
  const isClosed = app.status === 'ASSESSMENT_FAILED' || app.status === 'REJECTED';
  const interview = app.interviews?.[0];
  const phase = getInterviewPhase(interview);
  const openTest = () => navigate(`/assessment/${app.id}`);

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-semibold leading-snug">{app.job.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {app.job.department} · Applied {new Date(app.createdAt).toLocaleDateString()}
          </p>
        </div>
        <StatusBadge status={app.status} />
      </div>

      {isClosed ? (
        <Alert title="Application closed">
          {app.status === 'ASSESSMENT_FAILED'
            ? 'Unfortunately, the assessment criteria were not met for this role.'
            : 'We have decided to move forward with other candidates at this time.'}
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => onViewFeedback(app)}><MessageSquareText /> View AI feedback</Button>
          </div>
        </Alert>
      ) : (
        <ol className="border-t pt-5">
          <TimelineStep title="Application received" active={step === 0} done={step > 0} />

          <TimelineStep title="CV review and skill ratings" active={step === 1} done={step > 1}>
            {app.status === 'APPLIED' ? (
              <Alert variant="info" busy>We are reading the skills from your CV.</Alert>
            ) : (
              <p>
                {cvAnalysisFailed && step === 1
                  ? 'Your application was received, but your CV could not be analysed yet. Open your skills to try again or to add them yourself.'
                  : 'Your skills were read from your CV. Rate them from 1 to 5 stars before you start the assessment.'}
              </p>
            )}
            {step === 1 && <Button onClick={() => onRateSkills(app)}>Rate Skills to Continue</Button>}
          </TimelineStep>

          <TimelineStep title="Skills assessment" active={step >= 2 && step <= 4} done={step > 4}>
            {app.status === 'SKILL_RATED' && (
              <>
                <p>Your ratings are saved. The assessment has 10 questions about these skills, and its timer starts when they are ready.</p>
                <ul aria-label="Your skill ratings" className="flex flex-wrap gap-2">
                  {(app.skill_ratings ?? []).map((row) => (
                    <li key={row.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5 font-medium text-foreground">
                      <span className="break-words">{row.skill?.name}</span>
                      <Stars value={toStars(row.rating)} />
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button onClick={openTest}><Play /> Launch Test</Button>
                  <Button variant="outline" onClick={() => onRateSkills(app)}>Change Ratings</Button>
                </div>
              </>
            )}
            {app.status === 'ASSESSMENT_PENDING' && (
              <Alert variant="warning" title="Test in progress">
                The timer is running.
                <div className="mt-3"><Button size="sm" onClick={openTest}>Resume Test</Button></div>
              </Alert>
            )}
            {app.status === 'ASSESSMENT_COMPLETED' && (
              <Alert variant="info" busy title="Processing results">Your test has been submitted and is being evaluated.</Alert>
            )}
            {step > 4 && (
              <>
                <p>{step <= 6 ? 'Your answers were submitted. Please wait for the HR review and response.' : 'Your answers were reviewed by HR.'}</p>
                {app.score !== null && <p>Score: <span className="font-semibold text-foreground">{app.score}%</span></p>}
              </>
            )}
          </TimelineStep>

          <TimelineStep title="HR review" active={step === 5 || step === 6} done={step > 6}>
            {(step === 5 || step === 6) && <Alert variant="info">Awaiting HR review.</Alert>}
            {step > 6 && <p>HR review completed.</p>}
          </TimelineStep>

          <TimelineStep title="Interview scheduling" active={step === 7} done={step > 7}>
            {app.status === 'SHORTLISTED' && (
              <>
                <Alert variant="success" title="You are shortlisted">
                  Please share the times you are available for the interview. Times use your browser timezone: {getBrowserTimeZone()}.
                </Alert>
                <AvailabilityForm id={`availability-${app.id}`} isSubmitting={availability.isSubmitting} onSubmit={availability.submit} />
              </>
            )}
            {step > 7 && <p>Interview scheduled.</p>}
          </TimelineStep>

          <TimelineStep title="Video interview" active={step === 8} done={step > 8}>
            {app.status === 'INTERVIEW_SCHEDULED' && phase === 'passed' && (
              <Alert variant="warning" title="Interview not attended">The scheduled slot has passed. Please contact HR.</Alert>
            )}
            {app.status === 'INTERVIEW_SCHEDULED' && phase !== 'passed' && (
              <>
                <p className="font-medium text-foreground">
                  {phase === 'open'
                    ? 'Your interview is open now. Start it below.'
                    : `Your interview is scheduled for ${formatInterviewStart(interview?.startAt, interview?.date, interview?.timeSlot)} (${formatTimeZone(interview?.timeZone, interview?.startAt)}).`}
                </p>
                {phase === 'upcoming' && <p>The interview page opens only within your scheduled time slot.</p>}
                <Button onClick={() => navigate(`/interview/${app.id}`)} disabled={phase !== 'open'}><Video /> Start video interview</Button>
              </>
            )}
            {hasFinishedInterview(app) && <Alert variant="info">Video interview completed. Awaiting final HR decision.</Alert>}
            {app.status === 'SELECTED' && (
              <Alert variant="success" title="Congratulations, you have been selected">
                You cleared both interview rounds for this position. Onboarding details and next steps will be shared with you shortly.
              </Alert>
            )}
          </TimelineStep>

          <TimelineStep title="Hired" active={false} done={step === 10} isLast />
        </ol>
      )}
    </Card>
  );
}
