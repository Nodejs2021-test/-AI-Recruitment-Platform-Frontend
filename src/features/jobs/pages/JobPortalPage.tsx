import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Briefcase } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { EmptyState } from '@/components/common/EmptyState.js';
import { Loader } from '@/components/common/Loader.js';
import { PublicHeader } from '@/components/layout/PublicHeader.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { useGetCandidateApplicationsQuery } from '@/features/candidates/services/candidatesApi.js';
import { JobCard } from '@/features/jobs/components/JobCard.js';
import { JobFilters } from '@/features/jobs/components/JobFilters.js';
import { ResumeRequiredDialog } from '@/features/jobs/components/ResumeRequiredDialog.js';
import { UpgradeDialog } from '@/features/jobs/components/UpgradeDialog.js';
import { useApplyToJob } from '@/features/jobs/hooks/useApplyToJob.js';
import { useGetJobsQuery } from '@/features/jobs/services/jobsApi.js';
import type { Job } from '@/features/jobs/types/job.js';
import { NO_JOB_FILTERS } from '@/features/jobs/types/jobFilters.js';
import { useDebounce } from '@/hooks/useDebounce.js';
import { PREMIUM_UPGRADE_ENABLED } from '@/utils/constants.js';

export function JobPortalPage() {
  const { user } = useAuth();
  const isCandidate = user?.role?.toUpperCase() === 'CANDIDATE';
  const isPremium = user?.membershipType === 'Premium';
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(NO_JOB_FILTERS);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const { apply, submit, applyingId, resumeNeededFor, closeResumeDialog } = useApplyToJob();

  const { keyword, location, experience, department } = filters;
  const typed = useDebounce(useMemo(() => ({ keyword, location, experience }), [keyword, location, experience]));
  const { data: jobs = [], isLoading, isFetching, isError, refetch } = useGetJobsQuery({ ...typed, department: department === 'all' ? '' : department, status: 'OPEN' });
  // Same request as the unfiltered list, so the department options stay complete.
  const { data: allJobs = [] } = useGetJobsQuery({ keyword: '', location: '', experience: '', department: '', status: 'OPEN' });
  const { data: applications = [] } = useGetCandidateApplicationsQuery(undefined, { skip: !isCandidate });

  const departments = useMemo(
    () => [...new Set(allJobs.map((job) => job.department?.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [allJobs],
  );

  // After signing in from "Apply Now", bring the candidate back to that job.
  useEffect(() => {
    const requested = searchParams.get('applyJobId');
    if (!requested || !isCandidate || isLoading || jobs.length === 0) return;
    const remaining = new URLSearchParams(searchParams);
    remaining.delete('applyJobId');
    setSearchParams(remaining, { replace: true });

    const job = jobs.find(({ id }) => id === Number(requested));
    if (!job) return;
    setHighlightedId(job.id);
    requestAnimationFrame(() => document.getElementById(`job-card-${job.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    if (!applications.some((app: any) => app.jobId === job.id)) toast.info(`Ready to apply for ${job.title}. Click "Apply Now" to submit.`);
  }, [searchParams, setSearchParams, isCandidate, isLoading, jobs, applications]);

  const renderMatch = (job: Job) => {
    if (isPremium && job.matchPercentage !== undefined) return <Badge variant="success">{job.matchPercentage}% Match</Badge>;
    if (PREMIUM_UPGRADE_ENABLED && isCandidate && !isPremium) return <Button variant="link" size="sm" className="px-0" onClick={() => setIsUpgradeOpen(true)}>Match % (Premium)</Button>;
    return null;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">Open Positions</h1>
            <p className="mt-1.5 text-muted-foreground">Apply with your saved CV and follow each step from your dashboard.</p>
          </div>
          {!isLoading && !isError && <p className="text-sm tabular-nums text-muted-foreground">{jobs.length} open {jobs.length === 1 ? 'role' : 'roles'}</p>}
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <JobFilters filters={filters} departments={departments} onChange={setFilters} />
          <div className="space-y-4">
            {isLoading && <Loader label="Loading open roles..." />}
            {isError && <RetryAlert onRetry={() => void refetch()} isRetrying={isFetching}>We could not load the open roles.</RetryAlert>}
            {!isLoading && !isError && jobs.length === 0 && <EmptyState icon={Briefcase} title="No jobs found">Try changing your filters.</EmptyState>}
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                applicationStatus={applications.find((app: any) => app.jobId === job.id)?.status}
                isHighlighted={highlightedId === job.id}
                isApplying={applyingId === job.id}
                onApply={() => void apply(job)}
                match={renderMatch(job)}
              />
            ))}
          </div>
        </div>
      </main>
      {resumeNeededFor && <ResumeRequiredDialog job={resumeNeededFor} onClose={closeResumeDialog} onUploaded={(job) => void submit(job)} />}
      {isUpgradeOpen && <UpgradeDialog onClose={() => setIsUpgradeOpen(false)} />}
    </div>
  );
}
