import { useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Field, Input, Textarea } from '@/components/common/Input.js';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { useJobForm } from '@/features/jobs/hooks/useJobForm.js';
import type { Job, JobFormValues } from '@/features/jobs/types/job.js';
import { cn } from '@/utils/helpers.js';

const DEPARTMENTS = ['Engineering', 'Product', 'Design', 'Marketing'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract'];

// A saved or AI-extracted value may not be one of the usual options.
const withCurrent = (options: string[], current?: string) =>
  !current || options.includes(current) ? options : [...options, current];

const MODES = [
  { key: 'manual', label: 'Fill in manually' },
  { key: 'ai', label: 'AI Auto-Fill from a document' },
];

const TEXT_FIELDS: Partial<Record<keyof JobFormValues, { label: string; placeholder: string }>> = {
  title: { label: 'Job Title', placeholder: 'e.g. Senior Fullstack Engineer' },
  location: { label: 'Location', placeholder: 'e.g. Remote / New York' },
  experienceRequired: { label: 'Experience Required', placeholder: 'e.g. 3+ years' },
  salaryRange: { label: 'Salary Range', placeholder: 'e.g. $100,000 - $130,000' },
  requiredSkills: { label: 'Required Skills (comma separated)', placeholder: 'React, TypeScript, Node.js, PostgreSQL' },
};

/** Creates a job, or edits the given one. Mount it only while it is open, so it starts fresh. */
export function JobFormModal({ job, onClose }: { job: Job | null; onClose: () => void }) {
  const { form, setField, fieldErrors, error, clearErrors, save, remove, fillFromFile, isSaving, isDeleting, isParsing } = useJobForm(job, onClose);
  const [mode, setMode] = useState('manual');
  const [document, setDocument] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const text = (field: keyof JobFormValues) => (
    <Field label={TEXT_FIELDS[field]?.label} htmlFor={`job-${field}`} error={fieldErrors[field]}>
      <Input id={`job-${field}`} value={form[field]} placeholder={TEXT_FIELDS[field]?.placeholder} onChange={(event) => setField(field, event.target.value)} />
    </Field>
  );

  const choice = (field: keyof JobFormValues, label: string, options: string[]) => (
    <Field label={label} htmlFor={`job-${field}`} error={fieldErrors[field]}>
      <Select value={form[field]} onValueChange={(value) => setField(field, value)}>
        <SelectTrigger id={`job-${field}`}><SelectValue /></SelectTrigger>
        <SelectContent>
          {withCurrent(options, form[field]).map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );

  const confirmDelete = () => {
    const count = job?.applicationCount || 0;
    const impact = count > 0
      ? ` This also permanently deletes ${count} ${count === 1 ? 'application' : 'applications'} with their test results and interviews.`
      : '';
    if (window.confirm(`Delete "${job?.title}"?${impact} This cannot be undone.`)) void remove();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{job ? 'Edit Job Posting' : 'Create Job Posting'}</DialogTitle>
        </DialogHeader>

        {error && <Alert variant="destructive" className="whitespace-pre-line">{error}</Alert>}

        {!job && (
          <div className="flex border-b">
            {MODES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={mode === key}
                onClick={() => { setMode(key); clearErrors(); }}
                className={cn(
                  '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
                  mode === key ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {mode === 'ai' ? (
          <div className="space-y-4">
            <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
              <FileText aria-hidden="true" className="mx-auto h-6 w-6 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Upload a job description</p>
                <p className="mt-1 text-sm text-muted-foreground">PDF, DOC or DOCX. AI reads the role details and fills in the form for you to check.</p>
              </div>
              <input ref={fileInput} type="file" accept=".pdf,.doc,.docx" className="hidden" aria-label="Job description file" onChange={(event) => event.target.files?.[0] && setDocument(event.target.files[0])} />
              <Button type="button" variant="outline" className="max-w-full" onClick={() => fileInput.current?.click()}>
                <span className="truncate">{document ? document.name : 'Select JD File'}</span>
              </Button>
            </div>
            {document && (
              <Button
                type="button"
                className="w-full"
                isLoading={isParsing}
                onClick={async () => {
                  if (await fillFromFile(document)) {
                    setDocument(null);
                    setMode('manual');
                  }
                }}
              >
                {isParsing ? 'Parsing document...' : 'Parse JD & Auto-Fill Form'}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {text('title')}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {choice('department', 'Department', DEPARTMENTS)}
              {choice('employmentType', 'Employment Type', EMPLOYMENT_TYPES)}
              {text('location')}
              {text('experienceRequired')}
              {text('salaryRange')}
              <Field label="Status" htmlFor="job-status">
                <Select value={form.status} onValueChange={(value) => setField('status', value)}>
                  <SelectTrigger id="job-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            {text('requiredSkills')}
            <Field label="Job Description" htmlFor="job-description" error={fieldErrors.description}>
              <Textarea id="job-description" rows={5} value={form.description} placeholder="Responsibilities and requirements" onChange={(event) => setField('description', event.target.value)} />
            </Field>
          </div>
        )}

        <DialogFooter className="gap-2">
          {job && <Button type="button" variant="destructive" className="sm:mr-auto" onClick={confirmDelete} isLoading={isDeleting}>Delete Job</Button>}
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          {mode === 'manual' && <Button type="button" onClick={save} isLoading={isSaving}>{job ? 'Update Posting' : 'Publish Posting'}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
