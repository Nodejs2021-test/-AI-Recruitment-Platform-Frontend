import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { FormInput } from '@/components/common/FormInput.js';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { getResetToken, resetPassword } from '@/features/auth/services/passwordReset.js';
import { resetPasswordSchema } from '@/features/auth/validations/authSchemas.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token] = useState(getResetToken);
  const [apiError, setApiError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const submit = handleSubmit(async ({ newPassword }) => {
    if (!token) return;
    setApiError('');
    try {
      await resetPassword(token, newPassword);
      setIsSuccess(true);
      toast.success('Password updated successfully!');
      setTimeout(() => navigate('/login'), 3000);
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Failed to update your password. The link might be expired.'));
    }
  });

  if (!token) {
    return (
      <AuthLayout title="Invalid recovery link" description="No active verification token was found. The password reset link may have expired or is invalid." showBackToLogin>
        <Button onClick={() => navigate('/forgot-password')} size="lg" className="w-full">Request a New Link</Button>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout title="Password updated" description="Your password has been changed. Redirecting you to the login page...">
        <Button onClick={() => navigate('/login')} size="lg" className="w-full">Go to Login Page</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset Password" description="Enter and confirm your new password." showBackToLogin>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {apiError && <Alert variant="destructive">{apiError}</Alert>}
        <FormInput id="newPassword" label="New Password" type="password" autoComplete="new-password" register={register('newPassword')} error={errors.newPassword?.message} />
        <FormInput id="confirmPassword" label="Confirm Password" type="password" autoComplete="new-password" register={register('confirmPassword')} error={errors.confirmPassword?.message} />
        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Reset Password</Button>
      </form>
    </AuthLayout>
  );
}
