export interface Application {
  id: number;
  jobId: number;
  status: string;
  score: number | null;
  recommendation: string | null;
  createdAt: string;
  job: {
    id: number;
    title: string;
    department: string;
    requiredSkills: string[];
  };
  candidate?: any;
  skill_ratings?: any[];
  interviews?: any[];
}

/** The entries of the candidate menu. */
export type CandidateSection = 'applications' | 'availability' | 'resume-optimizer' | 'tests';

/** True once the candidate can share interview times for this application. */
export const hasInterviewStage = (app: { status: string }) => ['SHORTLISTED', 'INTERVIEW_SCHEDULED'].includes(app.status);
