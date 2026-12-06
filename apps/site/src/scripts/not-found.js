// The 404 page holds every language; show the one from the requested path (English has no prefix).
(() => {
  const lang = location.pathname.split('/')[1];
  const block = document.querySelector(`[data-locale="${lang}"]`);
  if (!block) return;
  document.querySelectorAll('[data-locale]').forEach((el) => {
    el.hidden = el !== block;
  });
  document.documentElement.lang = lang;
})();
