export interface Job {
  id: number;
  title: string;
  department: string;
  experienceRequired: string;
  employmentType: string;
  location: string;
  salaryRange: string;
  description: string;
  requiredSkills: string[] | string;
  status: string;
  createdAt: string;
  applicationCount?: number;
  matchPercentage?: number;
}

export interface JobFormValues extends Pick<Job, 'title' | 'department' | 'experienceRequired' | 'employmentType' | 'location' | 'salaryRange' | 'description' | 'status'> {
  /** Comma separated, as typed. */
  requiredSkills: string;
}
