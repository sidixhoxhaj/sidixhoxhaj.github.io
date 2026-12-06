import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

const field =
  'w-full rounded-button border border-rule bg-surface px-3 text-[15px] text-ink placeholder:text-ink-subtle focus-visible:border-ink aria-invalid:border-[#b42318]';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(field, 'h-10', className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(field, 'min-h-20 py-2 leading-relaxed', className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(field, 'h-10 cursor-pointer', className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<'label'>) {
  return <label className={cn('text-[13px] font-semibold text-ink', className)} {...props} />;
}

/** Help or error text under a field. */
export function FieldNote({
  className,
  tone = 'muted',
  ...props
}: ComponentProps<'p'> & { tone?: 'muted' | 'error' | 'warning' }) {
  return (
    <p
      className={cn(
        'text-[13px] leading-snug',
        tone === 'error' && 'text-[#b42318]',
        tone === 'warning' && 'text-[#8a5a00]',
        tone === 'muted' && 'text-ink-subtle',
        className,
      )}
      {...props}
    />
  );
}
