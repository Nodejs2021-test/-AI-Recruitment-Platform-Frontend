import { Field, Input } from '@/components/common/Input.js';
import { getResumeFileError } from '@/utils/helpers.js';

interface ResumeInputProps {
  id: string;
  label: string;
  error?: string;
  disabled?: boolean;
  /** Called with a usable file, or with null and the reason. */
  onSelect: (file: File | null, error: string) => void;
}

/** Lets the user choose a CV and checks its type and size. */
export function ResumeInput({ id, label, error, disabled, onSelect }: ResumeInputProps) {
  return (
    <Field label={label} htmlFor={id} hint="PDF, DOC or DOCX, up to 10 MB." error={error}>
      <Input
        id={id}
        type="file"
        accept=".pdf,.doc,.docx"
        disabled={disabled}
        className="h-auto cursor-pointer file:mr-3 file:cursor-pointer file:rounded file:bg-secondary file:px-3 file:py-1"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const problem = getResumeFileError(file);
          if (problem) event.target.value = '';
          onSelect(problem ? null : file, problem ?? '');
        }}
      />
    </Field>
  );
}
