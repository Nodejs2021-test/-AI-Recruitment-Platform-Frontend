import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { FormInput } from '@/components/common/FormInput.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import { loginSchema } from '@/features/auth/validations/authSchemas.js';

export function LoginForm() {
  const { login } = useAuth();
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setApiError('');
    try {
      await login(email, password);
    } catch (error: any) {
      setApiError(error.message || 'Login failed');
    }
  });

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {apiError && <Alert variant="destructive">{apiError}</Alert>}
      <FormInput id="signin-email" label="Email Address" type="email" autoComplete="email" placeholder="name@example.com" register={register('email')} error={errors.email?.message} />
      <FormInput
        id="signin-password"
        label="Password"
        type="password"
        autoComplete="current-password"
        register={register('password')}
        error={errors.password?.message}
        action={<Link to="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>}
      />
      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>Sign In</Button>
    </form>
  );
}
