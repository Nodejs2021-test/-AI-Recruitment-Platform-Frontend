export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  APPLIED: 'Applied',
  CV_ANALYZED: 'CV Analyzed',
  SKILL_RATED: 'Skill Rated',
  ASSESSMENT_PENDING: 'Assessment Pending',
  ASSESSMENT_COMPLETED: 'Assessment Completed',
  ASSESSMENT_QUALIFIED: 'Qualified',
  ASSESSMENT_FAILED: 'Not Qualified',
  HR_REVIEW: 'In Review',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  SELECTED: 'Selected',
  HIRED: 'Hired',
};

export const getStatusBadgeClass = (status: string): string => {
  switch (status) {
    case 'SELECTED':
    case 'HIRED':
    case 'ASSESSMENT_QUALIFIED':
    case 'QUALIFIED':
    case 'SHORTLISTED':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'REJECTED':
    case 'ASSESSMENT_FAILED':
    case 'FAILED':
    case 'DISQUALIFIED':
      return 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20';
    case 'HR_REVIEW':
    case 'REVIEW':
    case 'ASSESSMENT_PENDING':
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20';
    case 'INTERVIEW_SCHEDULED':
    case 'ASSESSMENT_COMPLETED':
    case 'CV_ANALYZED':
    case 'SKILL_RATED':
      return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
};
