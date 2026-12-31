import { toast } from 'react-toastify';
import { useAnalyzeCvMutation } from '@/features/candidates/services/candidatesApi.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

/** Runs a failed CV analysis again. */
export function useAnalyseCv() {
  const [analyseCv, { isLoading: isAnalysing }] = useAnalyzeCvMutation();

  const analyse = async (applicationId?: number) => {
    try {
      await analyseCv({ applicationId }).unwrap();
      toast.success('Your CV was analysed and your skills are updated.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Your CV could not be analysed. Please try again.'));
    }
  };
  return { analyse, isAnalysing };
}
