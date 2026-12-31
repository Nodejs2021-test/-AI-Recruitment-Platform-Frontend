import { useEffect, useMemo } from 'react';
import { useGetCandidateApplicationsQuery } from '@/features/candidates/services/candidatesApi.js';
import type { Application } from '@/features/candidates/types/application.js';
import { parseSkillList } from '@/utils/helpers.js';

const REFRESH_MS = 5000;

/** The candidate's applications. Reloads them while a CV is still being analysed. */
export function useCandidateApplications() {
  const { data = [], isLoading, isError, refetch } = useGetCandidateApplicationsQuery();
  const isAnalysing = data.some((app) => app.status === 'APPLIED');

  useEffect(() => {
    if (!isAnalysing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refetch();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [isAnalysing, refetch]);

  const applications = useMemo<Application[]>(
    () => data.map((app) => ({ ...app, job: app.job && { ...app.job, requiredSkills: parseSkillList(app.job.requiredSkills) } })),
    [data],
  );
  return { applications, isLoading, isError, refetch };
}
