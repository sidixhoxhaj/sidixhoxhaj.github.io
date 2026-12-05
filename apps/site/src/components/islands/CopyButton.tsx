import { useState } from 'react';

interface Props {
  text: string;
  label: string;
  copiedLabel: string;
  /** "accent": lime button inside the dark install box. "link": text button like the share links. */
  variant?: 'accent' | 'link';
}

export default function CopyButton({ text, label, copiedLabel, variant = 'accent' }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  const className =
    variant === 'accent'
      ? 'h-10 shrink-0 cursor-pointer rounded-card bg-accent px-3.5 text-[13px] font-semibold text-on-accent'
      : 'min-h-11 cursor-pointer py-2.5 text-[15px] font-semibold';

  return (
    <button type="button" onClick={() => void copy()} className={className}>
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
