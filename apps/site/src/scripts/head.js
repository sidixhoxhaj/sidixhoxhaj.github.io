// Runs in <head> before first paint: picks the theme and decides whether to show the first-visit loader.
(() => {
  const root = document.documentElement;
  try {
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const stored = localStorage.getItem('theme');
      root.dataset.theme = stored ? stored : dark.matches ? 'dark' : 'light';
    };
    apply();
    dark.addEventListener('change', apply);
    if (!localStorage.getItem('sx-intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('intro');
      localStorage.setItem('sx-intro', '1');
    }
  } catch {
    root.dataset.theme = 'light';
  }
})();
