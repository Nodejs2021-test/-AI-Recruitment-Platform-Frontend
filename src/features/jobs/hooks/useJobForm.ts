import { useState } from 'react';
import { toast } from 'react-toastify';
import { useCreateJobMutation, useDeleteJobMutation, useParseJdMutation, useUpdateJobMutation } from '@/features/jobs/services/jobsApi.js';
import type { Job, JobFormValues } from '@/features/jobs/types/job.js';
import { validateJobForm, type JobFormErrors } from '@/features/jobs/validations/jobForm.js';
import { getApiErrorMessage, parseSkillList } from '@/utils/helpers.js';

const EMPTY_FORM: JobFormValues = {
  title: '',
  department: 'Engineering',
  experienceRequired: '3+ years',
  employmentType: 'Full-time',
  location: 'Remote',
  salaryRange: '$80,000 - $110,000',
  description: '',
  requiredSkills: '',
  status: 'OPEN',
};

const toFormValues = ({ title, department, experienceRequired, employmentType, location, salaryRange, description, requiredSkills, status }: Job): JobFormValues => ({
  title, department, experienceRequired, employmentType, location, salaryRange, description, status,
  requiredSkills: parseSkillList(requiredSkills).join(', '),
});

/** State and actions of the create and edit form. Without a job it creates a new one. */
export function useJobForm(job: Job | null, onDone: () => void) {
  const [form, setForm] = useState<JobFormValues>(() => (job ? toFormValues(job) : EMPTY_FORM));
  const [fieldErrors, setFieldErrors] = useState<JobFormErrors>({});
  const [error, setError] = useState('');
  const [createJob, { isLoading: isCreating }] = useCreateJobMutation();
  const [updateJob, { isLoading: isUpdating }] = useUpdateJobMutation();
  const [deleteJob, { isLoading: isDeleting }] = useDeleteJobMutation();
  const [parseJd, { isLoading: isParsing }] = useParseJdMutation();

  const setField = (field: keyof JobFormValues, value: string) => setForm((current) => ({ ...current, [field]: value }));

  const clearErrors = () => {
    setError('');
    setFieldErrors({});
  };

  const fail = (err: unknown, fallback: string) => {
    const message = getApiErrorMessage(err, fallback);
    setError(message);
    toast.error(message);
  };

  const save = async () => {
    const errors = validateJobForm(form);
    setError('');
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const body = { ...form, requiredSkills: parseSkillList(form.requiredSkills) };
    try {
      if (job) await updateJob({ id: job.id, ...body }).unwrap();
      else await createJob(body).unwrap();
      toast.success(job ? 'Job updated successfully' : 'Job created successfully');
      onDone();
    } catch (err) {
      fail(err, 'Failed to save job posting. Please check your inputs.');
    }
  };

  const remove = async () => {
    if (!job) return;
    try {
      await deleteJob(job.id).unwrap();
      toast.success('Job deleted successfully');
      onDone();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete job'));
    }
  };

  /** Fills the form from an uploaded job description. Resolves to true when it worked. */
  const fillFromFile = async (file: File) => {
    const body = new FormData();
    body.append('jdFile', file);
    try {
      const data = await parseJd(body).unwrap();
      setForm({
        title: data.title || '',
        department: data.department || 'Engineering',
        experienceRequired: data.experienceRequired || '',
        employmentType: data.employmentType || 'Full-time',
        location: data.location || '',
        salaryRange: data.salaryRange || '',
        description: data.description || '',
        requiredSkills: parseSkillList(data.requiredSkills).join(', '),
        status: 'OPEN',
      });
      setError('');
      toast.success('The form was filled in from your document. Check it before publishing.');
      return true;
    } catch (err) {
      fail(err, 'Failed to parse JD. Please try again or create manually.');
      return false;
    }
  };

  return { form, setField, fieldErrors, error, clearErrors, save, remove, fillFromFile, isSaving: isCreating || isUpdating, isDeleting, isParsing };
}
