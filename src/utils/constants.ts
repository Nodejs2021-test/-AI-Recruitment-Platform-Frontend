/** Matches PREMIUM_SELF_UPGRADE_ENABLED on the backend. Keep off until billing exists. */
export const PREMIUM_UPGRADE_ENABLED = import.meta.env.VITE_PREMIUM_UPGRADE_ENABLED === 'true';

export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024;

export const MAX_STARS = 5;

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const APPLICATION_STATUSES: Record<string, { label: string; tone: Tone }> = {
  APPLIED: { label: 'Applied', tone: 'neutral' },
  CV_ANALYZED: { label: 'CV Analyzed', tone: 'info' },
  SKILL_RATED: { label: 'Skill Rated', tone: 'info' },
  ASSESSMENT_PENDING: { label: 'Assessment Pending', tone: 'warning' },
  ASSESSMENT_COMPLETED: { label: 'Assessment Completed', tone: 'info' },
  ASSESSMENT_QUALIFIED: { label: 'Qualified', tone: 'success' },
  ASSESSMENT_FAILED: { label: 'Not Qualified', tone: 'danger' },
  HR_REVIEW: { label: 'In Review', tone: 'warning' },
  SHORTLISTED: { label: 'Shortlisted', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  INTERVIEW_SCHEDULED: { label: 'Interview Scheduled', tone: 'info' },
  SELECTED: { label: 'Selected', tone: 'success' },
  HIRED: { label: 'Hired', tone: 'success' },
};

/** The order an application normally moves through. */
export const APPLICATION_FLOW = [
  'APPLIED', 'CV_ANALYZED', 'SKILL_RATED', 'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED', 'ASSESSMENT_QUALIFIED',
  'HR_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED',
];

/** From here on, shortlisting no longer applies. */
export const SHORTLISTED_OR_LATER = ['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED'];

export const INTERVIEW_STATUSES: Record<string, { label: string; tone: Tone }> = {
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  ACCEPTED: { label: 'Accepted', tone: 'info' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  UNAVAILABLE: { label: 'Alternative time required', tone: 'warning' },
  ALTERNATIVE_TIME_SUGGESTED: { label: 'Alternative suggested', tone: 'info' },
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  RESCHEDULED: { label: 'Rescheduled', tone: 'success' },
  IN_PROGRESS: { label: 'In progress', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  NOT_ATTENDED: { label: 'Not attended', tone: 'warning' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
};

/** The result of one assessment. */
export const TEST_OUTCOMES: Record<string, { label: string; tone: Tone }> = {
  QUALIFIED: { label: 'Qualified', tone: 'success' },
  REVIEW: { label: 'In Review', tone: 'warning' },
  FAILED: { label: 'Not Qualified', tone: 'danger' },
};
