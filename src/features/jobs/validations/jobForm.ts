import type { JobFormValues } from '@/features/jobs/types/job.js';
import { parseSkillList } from '@/utils/helpers.js';

export type JobFormErrors = Partial<Record<keyof JobFormValues, string>>;

export function validateJobForm(form: JobFormValues): JobFormErrors {
  const errors: JobFormErrors = {};

  if (!form.title.trim()) errors.title = 'Job title is required';
  else if (form.title.length < 5) errors.title = 'Must be at least 5 characters';
  else if (form.title.length > 100) errors.title = 'Must be less than 100 characters';

  if (!form.department.trim()) errors.department = 'Department is required';
  if (!form.location.trim()) errors.location = 'Location is required';
  if (!form.experienceRequired.trim()) errors.experienceRequired = 'Experience is required';

  if (!form.salaryRange.trim()) errors.salaryRange = 'Salary range is required';
  else if (form.salaryRange.trim().length < 2) errors.salaryRange = 'Invalid salary format';

  if (!form.description.trim()) errors.description = 'Description is required';
  else if (form.description.length < 20) errors.description = 'Description must be at least 20 characters';

  if (!form.requiredSkills.trim()) errors.requiredSkills = 'Required skills are needed';
  else if (parseSkillList(form.requiredSkills).length < 2) errors.requiredSkills = 'Provide at least 2 skills';

  return errors;
}
