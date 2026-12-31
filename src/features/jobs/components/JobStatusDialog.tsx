import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { useUpdateJobMutation } from '@/features/jobs/services/jobsApi.js';
import type { Job } from '@/features/jobs/types/job.js';
import { getApiErrorMessage, parseSkillList } from '@/utils/helpers.js';

/** Asks before a job is opened or closed for applications. */
export function JobStatusDialog({ job, onClose }: { job: Job; onClose: () => void }) {
  const [updateJob, { isLoading }] = useUpdateJobMutation();
  const isOpen = job.status === 'OPEN';

  const confirm = async () => {
    try {
      await updateJob({ ...job, requiredSkills: parseSkillList(job.requiredSkills), status: isOpen ? 'CLOSED' : 'OPEN' }).unwrap();
      toast.success('Status updated successfully');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update status'));
    } finally {
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isOpen ? 'Close this job?' : 'Open this job?'}</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{job.title}</span>{' '}
            {isOpen ? 'will no longer accept applications.' : 'will accept applications again.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={confirm} isLoading={isLoading}>Confirm Change</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
