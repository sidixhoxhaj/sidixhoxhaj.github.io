import { useEffect, useId, useRef, useState } from 'react';

interface Link {
  label: string;
  href: string;
  current: boolean;
}

interface Props {
  links: Link[];
  /** Link for the name at the top left of the open menu. */
  homeHref: string;
  navLabel: string;
  openLabel: string;
  closeLabel: string;
}

/**
 * Phone navigation: a "Menu" button that opens a full-screen panel with large links.
 * While open, the page under the panel is hidden (`menu-open` in global.css): iOS Safari
 * draws page content behind its floating toolbar even under a full-screen fixed panel. Escape or "Close" shuts it and returns focus to the button; Tab stays inside while open.
 */
export default function MobileMenu({ links, homeHref, navLabel, openLabel, closeLabel }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.classList.add('overflow-hidden', 'menu-open');
    closeButton.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !panel.current) return;
      const focusable = panel.current.querySelectorAll<HTMLElement>('a, button');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      root.classList.remove('overflow-hidden', 'menu-open');
      document.removeEventListener('keydown', onKey);
      openButton.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={openButton}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen(true);
        }}
        className="min-h-11 cursor-pointer px-1 text-[15px] font-semibold"
      >
        {openLabel}
      </button>
      {open && (
        <div
          ref={panel}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label={navLabel}
          className="mobile-menu fixed inset-x-0 top-0 z-50 flex h-lvh flex-col overflow-y-auto overscroll-contain bg-bg px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-6"
        >
          <div className="flex items-center justify-between">
            <a href={homeHref} className="font-display text-lg font-bold tracking-[-0.02em]">
              Sidi Xhoxhaj<span className="text-accent-ink">.</span>
            </a>
            <button
              ref={closeButton}
              type="button"
              onClick={() => {
                setOpen(false);
              }}
              className="min-h-11 cursor-pointer px-1 text-[15px] font-semibold"
            >
              {closeLabel}
            </button>
          </div>
          <nav aria-label={navLabel} className="mt-8">
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.href} className="mobile-menu-item">
                  <a
                    href={link.href}
                    aria-current={link.current ? 'page' : undefined}
                    className="display block py-2 text-[44px] leading-[1.05] text-ink-muted aria-[current]:text-ink"
                  >
                    {link.label}
                    {link.current && <span className="text-accent-ink">.</span>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
