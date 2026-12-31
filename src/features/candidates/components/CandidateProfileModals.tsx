import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { FormInput } from '@/components/common/FormInput.js';
import { Field, Input } from '@/components/common/Input.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { useChangePasswordMutation } from '@/features/auth/services/authApi.js';
import { useDeleteAccountMutation, useUpdateProfileMutation } from '@/features/candidates/services/candidatesApi.js';
import { changePasswordSchema, updateProfileSchema } from '@/features/candidates/validations/profileSchemas.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export type ProfileModal = 'profile' | 'password' | 'delete';

function EditProfileModal({ onClose }: { onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { fullName: user?.fullName || '', phoneNumber: user?.phoneNumber || '' },
  });

  const save = handleSubmit(async (values) => {
    try {
      const { user: saved } = await updateProfile(values).unwrap();
      updateUser({ fullName: saved.fullName, phoneNumber: saved.phoneNumber });
      toast.success('Profile updated successfully');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    }
  });

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Edit Profile</DialogTitle>
        <DialogDescription>Update your personal information. Email cannot be changed.</DialogDescription>
      </DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <FormInput id="profile-name" label="Full Name" register={register('fullName')} error={errors.fullName?.message} />
        <Field label="Email" htmlFor="profile-email"><Input id="profile-email" value={user?.email || ''} disabled /></Field>
        <FormInput id="profile-phone" label="Phone Number" register={register('phoneNumber')} error={errors.phoneNumber?.message} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={isLoading}>Save Changes</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const save = handleSubmit(async ({ newPassword }) => {
    try {
      await changePassword({ newPassword }).unwrap();
      toast.success('Password changed successfully');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to change password'));
    }
  });

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Change Password</DialogTitle>
        <DialogDescription>Enter a new password for your account.</DialogDescription>
      </DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <FormInput id="new-password" type="password" autoComplete="new-password" label="New Password" register={register('newPassword')} error={errors.newPassword?.message} />
        <FormInput id="confirm-password" type="password" autoComplete="new-password" label="Confirm New Password" register={register('confirmPassword')} error={errors.confirmPassword?.message} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={isLoading}>Update Password</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation();

  const confirm = async () => {
    try {
      await deleteAccount().unwrap();
      toast.success('Account permanently deleted');
      onClose();
      logout();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete account. Please try again.'));
    }
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Permanently Delete Account?</DialogTitle>
        <DialogDescription>This cannot be undone, and you will not be able to reuse this account.</DialogDescription>
      </DialogHeader>
      <Alert variant="destructive">
        <ul className="list-disc space-y-1 pl-4">
          <li>All active applications will be withdrawn.</li>
          <li>Your scheduled interviews will be cancelled.</li>
          <li>Your profile, results and uploaded resumes will be deleted.</li>
        </ul>
      </Alert>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>No, Keep Account</Button>
        <Button variant="destructive" onClick={confirm} isLoading={isLoading}>Yes, Delete Permanently</Button>
      </DialogFooter>
    </DialogContent>
  );
}

const MODALS = { profile: EditProfileModal, password: ChangePasswordModal, delete: DeleteAccountModal };

export function CandidateProfileModals({ open, onClose }: { open: ProfileModal | null; onClose: () => void }) {
  const Content = open && MODALS[open];
  return (
    <Dialog open={Boolean(open)} onOpenChange={(isOpen) => !isOpen && onClose()}>
      {Content && <Content onClose={onClose} />}
    </Dialog>
  );
}
