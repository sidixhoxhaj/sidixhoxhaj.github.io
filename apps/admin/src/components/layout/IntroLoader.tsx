import { useEffect, useState } from 'react';

const NAME = 'Sidi Xhoxhaj';

/**
 * The site's intro loader (styles in @sx/tokens/loader.css): types the name, then fades out.
 * The login page shows it every time it opens. Skipped when the user prefers reduced motion.
 */
export function IntroLoader() {
  const [visible, setVisible] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Same timing as the site: start at 80 ms, one letter every 62 ms, gone at 1.95 s.
    for (let i = 1; i <= NAME.length; i += 1) {
      timers.push(
        setTimeout(
          () => {
            setTyped(i);
          },
          80 + i * 62,
        ),
      );
    }
    timers.push(
      setTimeout(() => {
        setVisible(false);
      }, 1950),
    );
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="intro">
      <div className="loader" aria-hidden="true" data-testid="intro-loader">
        <p className="loader-name">
          <span>{NAME.slice(0, typed)}</span>
          <span className="loader-dot">{typed === NAME.length ? '.' : ''}</span>
          <span className="loader-caret" />
        </p>
        <div className="loader-bar" />
      </div>
    </div>
  );
}
