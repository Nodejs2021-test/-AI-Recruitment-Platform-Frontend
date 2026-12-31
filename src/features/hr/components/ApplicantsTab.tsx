import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Check, X } from 'lucide-react';
import { Badge, StatusBadge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { DataTable, type ColumnDef } from '@/components/common/DataTable.js';
import { useUpdateStatusMutation } from '@/features/candidates/services/candidatesApi.js';
import { PersonCell } from '@/features/hr/components/PersonCell.js';
import { APPLICATION_STATUSES, SHORTLISTED_OR_LATER, type Tone } from '@/utils/constants.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const RECOMMENDATIONS: Record<string, { label: string; tone: Tone }> = {
  SHORTLIST: { label: 'Shortlist', tone: 'success' },
  REVIEW: { label: 'Review', tone: 'warning' },
  REJECT: { label: 'Reject', tone: 'danger' },
};

const PENDING = <span className="text-xs text-muted-foreground">Pending</span>;

export function ApplicantsTab({ applicants, isLoading }: { applicants: any[]; isLoading: boolean }) {
  const navigate = useNavigate();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateStatusMutation();

  const setStatus = async (id: number, status: string) => {
    try {
      await updateStatus({ id, status, notes: '' }).unwrap();
      toast.success(`Status updated: ${APPLICATION_STATUSES[status].label}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update status'));
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: 'Candidate', key: 'name', render: (app) => <PersonCell name={app.name} details={[app.email, app.phone].filter(Boolean).join(' · ')} /> },
    { header: 'Position', key: 'appliedJob' },
    { header: 'Test Score', key: 'score', className: 'tabular-nums', render: (app) => (app.score ?? null) === null ? PENDING : `${app.score}%` },
    {
      header: 'Recommendation',
      key: 'recommendation',
      render: (app) => app.recommendation
        ? <Badge variant={RECOMMENDATIONS[app.recommendation]?.tone ?? 'danger'}>{RECOMMENDATIONS[app.recommendation]?.label ?? app.recommendation}</Badge>
        : PENDING,
    },
    { header: 'Status', key: 'status', render: (app) => <StatusBadge status={app.status} /> },
    {
      header: 'Actions',
      key: 'id',
      className: 'text-right',
      render: (app) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => navigate(`/applicant-details/${app.id}`)}>Review</Button>
          <Button
            size="icon"
            variant="outline"
            className="h-9 w-9 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-700"
            aria-label={`Shortlist ${app.name}`}
            title="Shortlist"
            disabled={isUpdating || SHORTLISTED_OR_LATER.includes(app.status)}
            onClick={() => setStatus(app.id, 'SHORTLISTED')}
          >
            <Check />
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-9 w-9 text-red-700 hover:bg-red-50 hover:text-red-700"
            aria-label={`Reject ${app.name}`}
            title="Reject"
            disabled={isUpdating || app.status === 'REJECTED'}
            onClick={() => {
              if (window.confirm(`Reject ${app.name} for ${app.appliedJob}? They will be notified by email.`)) void setStatus(app.id, 'REJECTED');
            }}
          >
            <X />
          </Button>
        </div>
      ),
    },
  ];

  return <DataTable columns={columns} data={applicants} isLoading={isLoading} emptyMessage="No active applications currently in the pipeline." />;
}
