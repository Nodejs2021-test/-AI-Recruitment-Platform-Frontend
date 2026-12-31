import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { FormInput } from '@/components/common/FormInput.js';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { requestPasswordReset } from '@/features/auth/services/passwordReset.js';
import { forgotPasswordSchema } from '@/features/auth/validations/authSchemas.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async ({ email }) => {
    setApiError('');
    try {
      await requestPasswordReset(email);
      setIsSubmitted(true);
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Failed to send reset link. Please try again.'));
    }
  });

  if (isSubmitted) {
    return (
      <AuthLayout title="Check your inbox" description="If an account is registered with that email, we've sent instructions on how to reset your password.">
        <Button onClick={() => navigate('/login')} size="lg" className="w-full">Return to Login</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot Password" description="Enter your registered email address and we will send you a link to reset your password." showBackToLogin>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {apiError && <Alert variant="destructive">{apiError}</Alert>}
        <FormInput id="email" label="Email Address" type="email" autoComplete="email" placeholder="name@example.com" register={register('email')} error={errors.email?.message} />
        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Send Reset Link</Button>
      </form>
    </AuthLayout>
  );
}
