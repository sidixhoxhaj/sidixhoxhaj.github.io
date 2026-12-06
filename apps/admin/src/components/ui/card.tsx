import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

/** White panel with a thin border, as in the design's editor side panel. */
export function Panel({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn('flex flex-col gap-4 rounded-card border border-card-border bg-surface p-5', className)}
      {...props}
    />
  );
}

export function PanelTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-base font-semibold', className)} {...props} />;
}
