import { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { useUpdateStatusMutation } from '@/features/candidates/services/candidatesApi.js';
import { APPLICATION_STATUSES } from '@/utils/constants.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

// Statuses HR can set by hand; the others are set by the assessment and interview flow.
const MANUAL_STATUSES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED', 'REJECTED'];

export function ApplicantStatusForm({ app }: { app: any }) {
  const [newStatus, setNewStatus] = useState('');
  const [updateStatus, { isLoading }] = useUpdateStatusMutation();

  const save = async () => {
    if (newStatus === 'REJECTED' && !window.confirm(`Reject ${app.candidate?.user?.fullName || 'this candidate'}? They will be notified by email.`)) return;
    try {
      await updateStatus({ id: app.id, status: newStatus, notes: '' }).unwrap();
      toast.success(`Status updated: ${APPLICATION_STATUSES[newStatus].label}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update status'));
    }
  };

  return (
    <Card className="space-y-3 p-5">
      <h3 className="text-sm font-semibold">Update status</h3>
      <Select value={newStatus || (MANUAL_STATUSES.includes(app.status) ? app.status : '')} onValueChange={setNewStatus}>
        <SelectTrigger aria-label="Pipeline status"><SelectValue placeholder={APPLICATION_STATUSES[app.status]?.label} /></SelectTrigger>
        <SelectContent>
          {MANUAL_STATUSES.map((status) => <SelectItem key={status} value={status}>{APPLICATION_STATUSES[status].label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button onClick={save} disabled={!newStatus || newStatus === app.status} isLoading={isLoading} className="w-full">Save Pipeline Status</Button>
    </Card>
  );
}
