export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024;

export function getResumeFileError(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !['pdf', 'doc', 'docx'].includes(extension)) {
    return 'Choose a PDF, DOC, or DOCX file.';
  }
  if (file.size === 0) {
    return 'The selected resume is empty.';
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return 'Resume must be 10 MB or smaller.';
  }
  return null;
}
