import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { DataTable, type ColumnDef } from '@/components/common/DataTable.js';
import { Switch } from '@/components/common/Switch.js';
import { JobFormModal } from '@/features/jobs/components/JobFormModal.js';
import { JobStatusDialog } from '@/features/jobs/components/JobStatusDialog.js';
import { useGetJobsQuery } from '@/features/jobs/services/jobsApi.js';
import type { Job } from '@/features/jobs/types/job.js';
import { formatTimeAgo } from '@/utils/helpers.js';

export function JobsTab() {
  const { data: jobs = [], isLoading } = useGetJobsQuery({});
  const [formFor, setFormFor] = useState<Job | 'new' | null>(null);
  const [statusJob, setStatusJob] = useState<Job | null>(null);

  const columns: ColumnDef<Job>[] = [
    {
      header: 'Role',
      key: 'title',
      render: (job) => (
        <div>
          <button
            type="button"
            className="rounded-sm text-left font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setFormFor(job)}
          >
            {job.title}
          </button>
          <div className="text-xs text-muted-foreground">{job.experienceRequired}</div>
        </div>
      ),
    },
    { header: 'Created', key: 'createdAt', className: 'text-muted-foreground', render: (job) => formatTimeAgo(job.createdAt) },
    { header: 'Applicants', key: 'applicationCount', className: 'tabular-nums', render: (job) => job.applicationCount || 0 },
    { header: 'Department', key: 'department' },
    { header: 'Location', key: 'location' },
    {
      header: 'Status',
      key: 'status',
      render: (job) => (
        <div className="flex items-center gap-2">
          <Switch checked={job.status === 'OPEN'} onCheckedChange={() => setStatusJob(job)} aria-label={`Accept applications for ${job.title}`} />
          <span className="text-xs text-muted-foreground">{job.status === 'OPEN' ? 'Open' : 'Closed'}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setFormFor('new')}><Plus /> New Posting</Button>
      </div>
      <DataTable columns={columns} data={jobs} isLoading={isLoading} emptyMessage="No job postings found." />
      {formFor && <JobFormModal job={formFor === 'new' ? null : formFor} onClose={() => setFormFor(null)} />}
      {statusJob && <JobStatusDialog job={statusJob} onClose={() => setStatusJob(null)} />}
    </div>
  );
}
