import type { ComponentProps, ReactNode } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field, Input } from '@/components/common/Input.js';

interface FormInputProps extends ComponentProps<'input'> {
  id: string;
  label: string;
  register: UseFormRegisterReturn;
  error?: string;
  action?: ReactNode;
}

/** A labelled input for react-hook-form. */
export function FormInput({ id, label, register, error, action, ...props }: FormInputProps) {
  return (
    <Field label={label} htmlFor={id} error={error} action={action}>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...register} {...props} />
    </Field>
  );
}
