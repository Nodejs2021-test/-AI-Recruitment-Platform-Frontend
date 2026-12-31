import { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { ResumeInput } from '@/components/common/ResumeInput.js';
import { useUpdateCvMutation } from '@/features/candidates/services/candidatesApi.js';
import type { Job } from '@/features/jobs/types/job.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

/** Asks for a CV before applying, then continues with the application. */
export function ResumeRequiredDialog({ job, onClose, onUploaded }: { job: Job; onClose: () => void; onUploaded: (job: Job) => void }) {
  const [resume, setResume] = useState<{ file: File | null; error: string }>({ file: null, error: '' });
  const [updateCv, { isLoading }] = useUpdateCvMutation();

  const upload = async () => {
    if (!resume.file) return;
    const formData = new FormData();
    formData.append('resume', resume.file);
    try {
      const { parsedData, message } = await updateCv(formData).unwrap();
      if (parsedData?.analysisStatus === 'FAILED') toast.error(message);
      else toast.success('CV uploaded. Submitting your application...');
      onClose();
      onUploaded(job);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not upload your CV. Please try again.'));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isLoading && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload a CV to apply</DialogTitle>
          <DialogDescription>A saved CV is not available for your account. Upload one to continue applying for {job.title}.</DialogDescription>
        </DialogHeader>
        <ResumeInput id="apply-resume-upload" label="CV / Resume" error={resume.error} disabled={isLoading} onSelect={(file, error) => setResume({ file, error })} />
        <DialogFooter>
          <Button variant="outline" disabled={isLoading} onClick={onClose}>Cancel</Button>
          <Button disabled={!resume.file} isLoading={isLoading} onClick={upload}>Upload CV & Apply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
