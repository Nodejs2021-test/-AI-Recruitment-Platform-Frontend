import axios from 'axios';
import { toast } from 'react-toastify';
import { ENDPOINTS } from '@/services/endpoints.js';

/** Shows a PDF in a new tab and downloads other formats, using the signed-in session. */
export const openResumeFile = async (resume: { id: number; fileName?: string }) => {
  const fileName = resume.fileName || 'resume';
  const isPdf = fileName.toLowerCase().endsWith('.pdf');
  // The tab has to open during the click, or the browser blocks it.
  const tab = isPdf ? window.open('', '_blank') : null;

  try {
    const { data } = await axios.get(ENDPOINTS.candidates.resumeFile(resume.id), { responseType: 'arraybuffer' });
    // The type is fixed here so that an uploaded file can never run as a web page.
    const url = URL.createObjectURL(new Blob([data], { type: isPdf ? 'application/pdf' : 'application/octet-stream' }));
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error: any) {
    tab?.close();
    toast.error(error.response?.status === 404 ? 'This CV file is no longer available.' : 'Could not open the CV. Please try again.');
  }
};
