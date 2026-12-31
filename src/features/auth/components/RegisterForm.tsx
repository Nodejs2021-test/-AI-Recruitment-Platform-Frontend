import { useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { FormInput } from '@/components/common/FormInput.js';
import { ResumeInput } from '@/components/common/ResumeInput.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { registerSchema } from '@/features/auth/validations/authSchemas.js';
import { PREMIUM_UPGRADE_ENABLED } from '@/utils/constants.js';

type RegisterValues = z.infer<typeof registerSchema>;

const MEMBERSHIP_PLANS = [
  { value: 'Non-Premium', title: 'Standard', description: 'Apply for jobs and track your applications.', price: 'Free' },
  { value: 'Premium', title: 'Premium', description: 'Adds job matching for your CV.', price: '$15 / month' },
];

// Fields the server can report a problem with, sent together with the CV.
const ACCOUNT_FIELDS = ['fullName', 'email', 'phoneNumber', 'password'] as const;

export function RegisterForm() {
  const { register: signup } = useAuth();
  const [apiError, setApiError] = useState('');
  const [resume, setResume] = useState<{ file: File | null; error: string }>({ file: null, error: '' });
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phoneNumber: '', password: '', confirmPassword: '', membershipType: 'Non-Premium' },
  });

  const submit: SubmitHandler<RegisterValues> = async (values) => {
    setApiError('');
    if (!resume.file) {
      setResume({ file: null, error: 'Please upload your CV/Resume file' });
      return;
    }

    const formData = new FormData();
    [...ACCOUNT_FIELDS, 'membershipType' as const].forEach((field) => formData.append(field, values[field]));
    formData.append('resume', resume.file);

    try {
      await signup(formData);
    } catch (error: any) {
      const message = error.message || 'Registration failed';
      if (ACCOUNT_FIELDS.includes(error.field)) setError(error.field, { type: 'manual', message }, { shouldFocus: true });
      else setApiError(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      {apiError && <Alert variant="destructive">{apiError}</Alert>}
      <FormInput id="signup-name" label="Full Name" autoComplete="name" register={register('fullName')} error={errors.fullName?.message} />
      <FormInput id="signup-email" label="Email Address" type="email" autoComplete="email" placeholder="name@example.com" register={register('email')} error={errors.email?.message} />
      <FormInput id="signup-phone" label="Phone Number" type="tel" autoComplete="tel-national" placeholder="10 digit number" register={register('phoneNumber')} error={errors.phoneNumber?.message} />
      <FormInput id="signup-password" label="Password" type="password" autoComplete="new-password" register={register('password')} error={errors.password?.message} />
      <FormInput id="signup-confirm" label="Confirm Password" type="password" autoComplete="new-password" register={register('confirmPassword')} error={errors.confirmPassword?.message} />

      {PREMIUM_UPGRADE_ENABLED && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Membership</legend>
          <div className="grid grid-cols-2 gap-3">
            {MEMBERSHIP_PLANS.map((plan) => (
              <label key={plan.value} className="flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm focus-within:ring-2 focus-within:ring-ring has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <input type="radio" value={plan.value} className="sr-only" {...register('membershipType')} />
                <span className="font-medium">{plan.title}</span>
                <span className="text-xs text-muted-foreground">{plan.description}</span>
                <span className="mt-auto pt-1 text-xs font-medium text-primary">{plan.price}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <ResumeInput id="signup-resume" label="CV / Resume" error={resume.error} onSelect={(file, error) => setResume({ file, error })} />
      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>{isSubmitting ? 'Registering and reading your CV...' : 'Register & Log In'}</Button>
    </form>
  );
}
