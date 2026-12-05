// The 404 page holds all three languages; show the one from the requested path.
(() => {
  const lang = location.pathname.split('/')[1];
  const block = document.querySelector(`[data-locale="${lang}"]`);
  if (!block) return;
  document.querySelectorAll('[data-locale]').forEach((el) => {
    el.hidden = el !== block;
  });
  document.documentElement.lang = lang;
})();
