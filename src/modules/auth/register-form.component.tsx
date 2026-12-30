import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from './auth.validation.js';
import { useAuth } from '@/app/providers/AuthProvider.js';
import { Button } from '@/components/ui/Button/index.js';
import { FormInput } from '@/components/forms/FormInput.js';
import { Alert, AlertDescription } from '@/components/ui/Alert/index.js';
import { Mail, Lock, User as UserIcon, Phone, AlertCircle } from 'lucide-react';
import { getResumeFileError } from '@/utils/resume-file.js';
import { PREMIUM_UPGRADE_ENABLED } from '@/utils/features.js';

const MEMBERSHIP_PLANS = [
  { value: 'Non-Premium', title: 'Standard Plan', description: 'Basic applications and dashboards.', price: 'FREE' },
  { value: 'Premium', title: 'AI Premium', description: 'Unlock AI job matching and assessments.', price: '$15 / mo' },
];

export function RegisterForm() {
  const { register: signup } = useAuth();
  const [apiError, setApiError] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      membershipType: 'Non-Premium'
    }
  });

  const membershipType = watch('membershipType');

  const onSubmit = async (data: any) => {
    setApiError('');
    setResumeError('');

    if (!resumeFile) {
      setResumeError('Please upload your CV/Resume file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('fullName', data.fullName);
      formData.append('email', data.email);
      formData.append('phoneNumber', data.phoneNumber);
      formData.append('password', data.password);
      formData.append('membershipType', data.membershipType);
      formData.append('resume', resumeFile);

      await signup(formData);
    } catch (err: any) {
      const errMsg = err.message || 'Registration failed';
      const field = err.field;
      if (['fullName', 'email', 'phoneNumber', 'password'].includes(field)) {
        setError(field, { type: 'manual', message: errMsg }, { shouldFocus: true });
      } else {
        setApiError(errMsg);
      }
    }
  };

  return (
    <div className="space-y-6">
      {apiError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="font-semibold">{apiError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormInput
          id="signup-name"
          label="Full Name"
          type="text"
          placeholder="John Doe"
          icon={<UserIcon className="h-4 w-4" />}
          register={register('fullName')}
          error={errors.fullName?.message as string}
        />

        <FormInput
          id="signup-email"
          label="Email Address"
          type="email"
          placeholder="name@example.com"
          icon={<Mail className="h-4 w-4" />}
          register={register('email')}
          error={errors.email?.message as string}
        />

        <FormInput
          id="signup-phone"
          label="Phone Number"
          type="tel"
          placeholder="10 digit number"
          icon={<Phone className="h-4 w-4" />}
          register={register('phoneNumber')}
          error={errors.phoneNumber?.message as string}
        />

        <FormInput
          id="signup-password"
          label="Password"
          type="password"
          placeholder="••••••••"
          icon={<Lock className="h-4 w-4" />}
          register={register('password')}
          error={errors.password?.message as string}
        />

        <FormInput
          id="signup-confirm"
          label="Confirm Password"
          type="password"
          placeholder="••••••••"
          icon={<Lock className="h-4 w-4" />}
          register={register('confirmPassword')}
          error={errors.confirmPassword?.message as string}
        />

        {PREMIUM_UPGRADE_ENABLED && (
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-bold text-foreground">Select Your Membership Plan</legend>
            <div className="grid grid-cols-2 gap-3.5">
              {MEMBERSHIP_PLANS.map((plan) => (
                <label
                  key={plan.value}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-colors text-left flex flex-col justify-between min-h-28 focus-within:ring-2 focus-within:ring-ring ${
                    membershipType === plan.value ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40'
                  }`}
                >
                  <input type="radio" value={plan.value} className="sr-only" {...register('membershipType')} />
                  <span>
                    <span className="font-extrabold text-sm block text-foreground">{plan.title}</span>
                    <span className="text-xs font-medium text-muted-foreground mt-1 block leading-tight">{plan.description}</span>
                  </span>
                  <span className="font-extrabold text-xs text-primary mt-2">{plan.price}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="space-y-1">
          <label htmlFor="signup-resume" className="text-sm font-semibold text-foreground">Upload CV / Resume (PDF, DOC, DOCX; up to 10 MB)</label>
          <div className="flex flex-col gap-1.5 border border-dashed rounded-md p-3.5 bg-card">
            <input 
              id="signup-resume"
              type="file" 
              accept=".pdf,.doc,.docx"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  const file = e.target.files[0];
                  const validationError = getResumeFileError(file);
                  if (validationError) {
                    setResumeFile(null);
                    setResumeError(validationError);
                    e.target.value = '';
                  } else {
                    setResumeFile(file);
                    setResumeError('');
                  }
                }
              }} 
              className="w-full text-sm text-muted-foreground file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-zinc-800 file:text-white hover:file:bg-zinc-700 cursor-pointer"
            />
            {resumeFile && (
              <p className="text-xs text-green-700 dark:text-green-400 font-semibold">Selected: {resumeFile.name}</p>
            )}
          </div>
          {resumeError && (
            <p className="text-xs font-semibold text-destructive">{resumeError}</p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full font-bold mt-4" disabled={isSubmitting}>
          {isSubmitting ? 'Registering & Analyzing CV...' : 'Register & Log In'}
        </Button>
      </form>
    </div>
  );
}

export default RegisterForm;
