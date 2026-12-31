import type { ReactNode } from 'react';
import { Badge, StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import type { Job } from '@/features/jobs/types/job.js';
import { cn, parseSkillList } from '@/utils/helpers.js';

interface JobCardProps {
  job: Job;
  /** Set when the candidate has already applied. */
  applicationStatus?: string;
  isHighlighted: boolean;
  isApplying: boolean;
  onApply: () => void;
  /** Match percentage or a similar note. */
  match?: ReactNode;
}

export function JobCard({ job, applicationStatus, isHighlighted, isApplying, onApply, match }: JobCardProps) {
  const facts = [['Location', job.location], ['Salary', job.salaryRange], ['Experience', job.experienceRequired]];
  return (
    <Card id={`job-card-${job.id}`} className={cn('p-5 sm:p-6', isHighlighted && 'border-primary ring-2 ring-primary/20')}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold">{job.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{job.department} · {job.employmentType}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {match}
          {applicationStatus
            ? <div className="flex items-center gap-2 text-sm text-muted-foreground">Applied <StatusBadge status={applicationStatus} /></div>
            : <Button className="w-full sm:w-auto" onClick={onApply} isLoading={isApplying}>Apply Now</Button>}
        </div>
      </div>
      <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{job.description}</p>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {facts.map(([label, value]) => (
          <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {parseSkillList(job.requiredSkills).map((skill) => <Badge key={skill} variant="secondary">{skill}</Badge>)}
      </div>
    </Card>
  );
}
