import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'info';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        {
          'bg-surface-3 text-zinc-300': variant === 'default',
          'bg-green-500/20 text-green-400': variant === 'success',
          'bg-red-500/20 text-red-400': variant === 'danger',
          'bg-yellow-500/20 text-yellow-400': variant === 'warning',
          'bg-blue-500/20 text-blue-400': variant === 'info',
        },
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
