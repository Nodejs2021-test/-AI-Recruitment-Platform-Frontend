import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { DataTable, type ColumnDef } from '@/components/common/DataTable.js';
import { Input } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { useGetAdminTestsQuery } from '@/features/assessments/services/assessmentsApi.js';
import { PersonCell } from '@/features/hr/components/PersonCell.js';
import type { TestFilters } from '@/features/hr/types/testFilters.js';
import { useGetJobsQuery } from '@/features/jobs/services/jobsApi.js';
import { useDebounce } from '@/hooks/useDebounce.js';
import { APPLICATION_STATUSES, SHORTLISTED_OR_LATER, TEST_OUTCOMES } from '@/utils/constants.js';

const STATUS_OPTIONS = ['ASSESSMENT_QUALIFIED', 'HR_REVIEW', ...SHORTLISTED_OR_LATER, 'REJECTED'].map((status) => [status, APPLICATION_STATUSES[status].label]);
const OUTCOME_OPTIONS = Object.entries(TEST_OUTCOMES).map(([value, { label }]) => [value, label]);

function FilterSelect({ label, all, value, options, onChange }: { label: string; all: string; value: string; options: string[][]; onChange: (value: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">{all}</SelectItem>
        {options.map(([option, text]) => <SelectItem key={option} value={option}>{text}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

interface AssessmentsTabProps {
  filters: TestFilters;
  onFiltersChange: (filters: TestFilters) => void;
}

export function AssessmentsTab({ filters, onFiltersChange }: AssessmentsTabProps) {
  const navigate = useNavigate();
  const { candidateName, minScore, jobTitle, testStatus, passFail } = filters;
  const typed = useDebounce(useMemo(() => ({ candidateName, minScore }), [candidateName, minScore]));
  const { data: jobs = [] } = useGetJobsQuery({});
  const { data, isLoading } = useGetAdminTestsQuery({ ...typed, jobTitle, testStatus, passFail }, { refetchOnMountOrArgChange: true });

  const set = (change: Partial<TestFilters>) => onFiltersChange({ ...filters, ...change });
  const tests = (data?.tests || []).map((test: any) => ({ ...test, id: test.applicationId }));

  const columns: ColumnDef<any>[] = [
    { header: 'Candidate', key: 'candidateName', render: (test) => <PersonCell name={test.candidateName} details={test.candidateEmail} /> },
    { header: 'Applied Role', key: 'jobTitle' },
    { header: 'Score', key: 'score', className: 'tabular-nums', render: (test) => `${test.score}%` },
    { header: 'Outcome', key: 'passFail', render: (test) => <Badge variant={TEST_OUTCOMES[test.passFail]?.tone ?? 'neutral'}>{TEST_OUTCOMES[test.passFail]?.label ?? test.passFail}</Badge> },
    { header: 'Status', key: 'testStatus', render: (test) => <StatusBadge status={test.testStatus} /> },
    { header: 'Time Taken', key: 'timeTaken', className: 'text-muted-foreground' },
    {
      header: 'Actions',
      key: 'applicationId',
      className: 'text-right',
      render: (test) => <Button size="sm" variant="outline" onClick={() => navigate(`/applicant-details/${test.applicationId}`)}>View Test Report</Button>,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input aria-label="Candidate name or email" placeholder="Candidate name or email" value={candidateName} onChange={(event) => set({ candidateName: event.target.value })} />
        <FilterSelect label="Job" all="All jobs" value={jobTitle} options={[...new Set(jobs.map((job) => job.title))].map((title) => [title, title])} onChange={(value) => set({ jobTitle: value })} />
        <FilterSelect label="Outcome" all="All outcomes" value={passFail} options={OUTCOME_OPTIONS} onChange={(value) => set({ passFail: value })} />
        <FilterSelect label="Application status" all="All statuses" value={testStatus} options={STATUS_OPTIONS} onChange={(value) => set({ testStatus: value })} />
        <Input aria-label="Minimum score in percent" placeholder="Minimum score %" type="number" min={0} max={100} value={minScore} onChange={(event) => set({ minScore: event.target.value })} />
      </div>
      <DataTable columns={columns} data={tests} isLoading={isLoading} emptyMessage="No candidate test attempts found matching the selected filters." />
    </div>
  );
}
