import { Dialog as D } from 'radix-ui';
import type { ReactNode, SubmitEvent } from 'react';
import { Button } from './button';

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  submitLabel: string;
  submitDisabled?: boolean;
  onSubmit: () => void;
  children: ReactNode;
}

/** A small dialog with a form, used by the editor toolbar (link, image, skill card). */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  submitDisabled,
  onSubmit,
  children,
}: FormDialogProps) {
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onSubmit();
  };
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <D.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-card border border-card-border bg-surface p-6 shadow-xl">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <D.Title className="text-lg font-semibold">{title}</D.Title>
            {description ? (
              <D.Description className="text-sm leading-relaxed text-ink-muted">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
            {children}
            <div className="flex justify-end gap-2">
              <D.Close asChild>
                <Button variant="outline">Cancel</Button>
              </D.Close>
              <Button type="submit" disabled={submitDisabled}>
                {submitLabel}
              </Button>
            </div>
          </form>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
