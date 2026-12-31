import { toast } from 'react-toastify';
import type { AvailabilitySlot } from '@/features/candidates/components/AvailabilityForm.js';
import { useSubmitSlotsMutation } from '@/features/interviews/services/interviewsApi.js';
import { getBrowserTimeZone } from '@/features/interviews/utils/interviewTime.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export function useSubmitAvailability() {
  const [submitSlots, { isLoading: isSubmitting }] = useSubmitSlotsMutation();

  const submit = async (slots: AvailabilitySlot[]) => {
    try {
      await submitSlots(slots.map((slot) => ({ ...slot, timeZone: getBrowserTimeZone() }))).unwrap();
      toast.success('Your availability has been submitted. HR will review and confirm your interview slot.');
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to submit availability'));
      return false;
    }
  };
  return { submit, isSubmitting };
}
