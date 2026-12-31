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
