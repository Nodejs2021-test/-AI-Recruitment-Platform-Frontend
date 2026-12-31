import { useState } from 'react';
import { toast } from 'react-toastify';
import { useMatchResumeMutation, useOptimizeResumeMutation } from '@/features/candidates/services/candidatesApi.js';
import { getApiErrorMessage, parseSkillList } from '@/utils/helpers.js';

export const CUSTOM_JOB = 'custom';

export interface MatchResult {
  matchPercentage: number;
  missingSkills: string[];
  keywords: string[];
  suggestions: string[];
  originalResumeText: string;
}

/** Kept by the page, so the result is still there after visiting another tab. */
export function useResumeOptimizer() {
  const [selectedJobId, setSelectedJobId] = useState(CUSTOM_JOB);
  const [jobDescription, setJobDescription] = useState('');
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [resume, setResume] = useState<any | null>(null);
  const [matchResume, { isLoading: isMatching }] = useMatchResumeMutation();
  const [optimizeResume, { isLoading: isOptimizing }] = useOptimizeResumeMutation();

  const selectJob = (jobId: string, jobs: any[]) => {
    setSelectedJobId(jobId);
    const job = jobs.find((item) => String(item.id) === jobId);
    if (job) setJobDescription(`${job.description}\n\nKey Requirements:\n${parseSkillList(job.requiredSkills).join('\n')}`);
    else if (jobId === CUSTOM_JOB) setJobDescription('');
  };

  const analyseMatch = async () => {
    if (!jobDescription.trim()) {
      toast.error('Please select a job or paste a job description.');
      return;
    }
    const formData = new FormData();
    formData.append('jobDescription', jobDescription);
    try {
      setMatch(await matchResume(formData).unwrap());
      setResume(null);
      toast.success('Your CV was compared with the job description.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to match resume. Please try again.'));
    }
  };

  const generateResume = async () => {
    if (!match) return;
    try {
      setResume(await optimizeResume({ jobDescription, originalResumeText: match.originalResumeText }).unwrap());
      toast.success('Your tailored resume is ready to review.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to generate optimized resume. Please try again.'));
    }
  };

  return { selectedJobId, selectJob, jobDescription, setJobDescription, match, analyseMatch, isMatching, resume, setResume, generateResume, isOptimizing };
}
