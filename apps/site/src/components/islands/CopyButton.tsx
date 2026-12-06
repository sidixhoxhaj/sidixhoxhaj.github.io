import { useEffect, useRef, useState } from 'react';

interface Props {
  text: string;
  label: string;
  copiedLabel: string;
  /** "accent": lime button inside the dark install box. "pill": text button with a link icon, e.g. copy an article link. */
  variant?: 'accent' | 'pill';
}

/** How long the "copied" state shows before the label changes back. */
const RESET_MS = 2000;

export default function CopyButton({ text, label, copiedLabel, variant = 'accent' }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCopied(false);
    }, RESET_MS);
  }

  if (variant === 'accent') {
    return (
      <button
        type="button"
        onClick={() => void copy()}
        className="h-10 shrink-0 cursor-pointer rounded-card bg-accent px-3.5 text-[13px] font-semibold text-on-accent"
      >
        <span aria-live="polite">{copied ? copiedLabel : label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      data-copied={copied || undefined}
      className="copy-pill inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold transition-colors duration-300 hover:text-accent-ink data-[copied]:text-accent-ink"
    >
      <svg
        key={copied ? 'check' : 'link'}
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="copy-pill-icon"
      >
        {copied ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        ) : (
          <>
            <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
            <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
          </>
        )}
      </svg>
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
