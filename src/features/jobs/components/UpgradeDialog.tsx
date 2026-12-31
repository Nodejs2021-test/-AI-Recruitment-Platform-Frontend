import { toast } from 'react-toastify';
import { Button } from '@/components/common/Button.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { useUpgradeCandidateMutation } from '@/features/candidates/services/candidatesApi.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const BENEFITS = [
  ['Job match percentage', 'See how well your CV fits each job description.'],
  ['CV analysis', 'Your skills, certifications, languages and projects read from your CV.'],
  ['Resume suggestions', 'Keywords and changes to consider for each job.'],
];

export function UpgradeDialog({ onClose }: { onClose: () => void }) {
  const { updateUser } = useAuth();
  const [upgrade, { isLoading }] = useUpgradeCandidateMutation();

  const confirm = async () => {
    try {
      await upgrade().unwrap();
      updateUser({ membershipType: 'Premium' });
      toast.success('Your account is now Premium.');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Upgrade failed'));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upgrade to Premium</DialogTitle>
          <DialogDescription>$19, paid once.</DialogDescription>
        </DialogHeader>
        <dl className="divide-y rounded-lg border text-sm">
          {BENEFITS.map(([title, text]) => (
            <div key={title} className="px-4 py-3"><dt className="font-medium">{title}</dt><dd className="text-muted-foreground">{text}</dd></div>
          ))}
        </dl>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Maybe Later</Button>
          <Button onClick={confirm} isLoading={isLoading}>Upgrade Now</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
