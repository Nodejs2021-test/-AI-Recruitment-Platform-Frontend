import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { useApplyJobMutation, useGetCandidateProfileQuery } from '@/features/candidates/services/candidatesApi.js';
import type { Job } from '@/features/jobs/types/job.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

/** Applies for a job, asking for a sign-in or a CV first when one is missing. */
export function useApplyToJob() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applyJob] = useApplyJobMutation();
  const { data: profile, refetch: refetchProfile } = useGetCandidateProfileQuery(undefined, { skip: user?.role !== 'CANDIDATE' });
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [resumeNeededFor, setResumeNeededFor] = useState<Job | null>(null);

  const submit = async (job: Job) => {
    setApplyingId(job.id);
    try {
      await applyJob({ jobId: job.id }).unwrap();
      toast.success('Application submitted. We are analysing your CV.');
      navigate('/candidate-dashboard');
    } catch (error: any) {
      const message = getApiErrorMessage(error, 'Failed to submit application. Please try again.');
      if (error.status === 409 && /cv|resume/i.test(message)) setResumeNeededFor(job);
      else toast.error(message);
    } finally {
      setApplyingId(null);
    }
  };

  const apply = async (job: Job) => {
    if (!user) {
      navigate(`/login?applyJobId=${job.id}`);
      return;
    }
    if (user.role !== 'CANDIDATE') {
      toast.warn('Only candidates can apply for jobs.');
      return;
    }

    const current = profile ?? (await refetchProfile()).data;
    if (!current) {
      toast.error('Could not verify your saved CV. Please try again.');
      return;
    }
    const hasResume = current.resumeAvailable ?? current.resumes?.some((resume: any) => resume.available !== false) ?? false;
    if (hasResume) await submit(job);
    else setResumeNeededFor(job);
  };

  return { apply, submit, applyingId, resumeNeededFor, closeResumeDialog: () => setResumeNeededFor(null) };
}
