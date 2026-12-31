import type { ComponentProps } from 'react';
import { cn } from '@/utils/helpers.js';

type DivProps = ComponentProps<'div'>;

export const Card = ({ className, ...props }: DivProps) => <div className={cn('rounded-lg border bg-card text-card-foreground', className)} {...props} />;
export const CardHeader = ({ className, ...props }: DivProps) => <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />;
export const CardTitle = ({ className, ...props }: DivProps) => <div className={cn('font-semibold leading-none', className)} {...props} />;
export const CardDescription = ({ className, ...props }: DivProps) => <div className={cn('text-sm text-muted-foreground', className)} {...props} />;
export const CardContent = ({ className, ...props }: DivProps) => <div className={cn('p-6 pt-0', className)} {...props} />;
