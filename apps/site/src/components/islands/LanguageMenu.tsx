import { useEffect, useId, useRef, useState } from 'react';

interface Option {
  code: string;
  name: string;
  href: string;
  current: boolean;
}

interface Props {
  label: string;
  options: Option[];
}

/** Dropdown at the end of the main menu; links to the same page in each language. */
export default function LanguageMenu({ label, options }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = options.find((option) => option.current);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        root.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative ml-2">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setOpen((value) => !value);
        }}
        className="flex h-11 items-center gap-1.5 rounded-pill border border-rule px-3 text-[13px] font-semibold uppercase"
      >
        {current?.code}
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute right-0 z-20 mt-2 min-w-40 rounded-card border border-card-border bg-surface py-1 shadow-lg"
      >
        {options.map((option) => (
          <li key={option.code}>
            <a
              href={option.href}
              hrefLang={option.code}
              lang={option.code}
              aria-current={option.current ? 'true' : undefined}
              className="flex min-h-11 items-center justify-between gap-4 px-4 text-[15px] hover:bg-bg aria-[current]:font-semibold"
            >
              {option.name}
              <span className="text-xs uppercase text-ink-subtle">{option.code}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
