import { Badge } from '@/components/common/Badge.js';
import { DataTable, type ColumnDef } from '@/components/common/DataTable.js';
import { PersonCell } from '@/features/hr/components/PersonCell.js';
import { useGetAuditLogsQuery } from '@/features/interviews/services/interviewsApi.js';

const COLUMNS: ColumnDef<any>[] = [
  {
    header: 'Time',
    key: 'timestamp',
    className: 'whitespace-nowrap text-muted-foreground',
    render: (log) => new Date(log.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }),
  },
  { header: 'User', key: 'user', render: (log) => log.user ? <PersonCell name={log.user.fullName} details={log.user.email} /> : <span className="text-muted-foreground">System</span> },
  { header: 'Event', key: 'action', render: (log) => <Badge variant="neutral">{log.action}</Badge> },
  { header: 'Details', key: 'details' },
  { header: 'IP', key: 'ipAddress', className: 'font-mono text-xs text-muted-foreground', render: (log) => log.ipAddress || 'Unknown' },
];

export function AuditLogTab() {
  const { data: logs = [], isLoading } = useGetAuditLogsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <DataTable columns={COLUMNS} data={logs} isLoading={isLoading} emptyMessage="No audit logs recorded yet." />;
}
