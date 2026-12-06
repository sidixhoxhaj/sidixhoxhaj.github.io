import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** An on/off switch: a checkbox with the switch role, a label and optional help text. */
export function Switch({
  label,
  help,
  className,
  id,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'role'> & { label: string; help?: string; id: string }) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-describedby={help ? `${id}-help` : undefined}
        className={cn(
          'mt-0.5 h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-pill border border-rule bg-ink/15 transition-colors checked:border-ink checked:bg-ink',
          'relative before:absolute before:left-0.5 before:top-0.5 before:size-[18px] before:rounded-full before:bg-white before:shadow-sm before:transition-transform before:content-[""] checked:before:translate-x-5',
          className,
        )}
        {...props}
      />
      <div className="flex min-h-11 flex-col justify-center">
        <label htmlFor={id} className="cursor-pointer text-[15px] font-semibold text-ink">
          {label}
        </label>
        {help && (
          <p id={`${id}-help`} className="text-[13px] leading-snug text-ink-subtle">
            {help}
          </p>
        )}
      </div>
    </div>
  );
}
