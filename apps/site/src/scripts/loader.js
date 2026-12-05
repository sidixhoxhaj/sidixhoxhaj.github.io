// Types the name in the first-visit loader, then removes it at 1.95 s.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  const text = document.getElementById('loader-text');
  const dot = document.getElementById('loader-dot');
  const name = 'Sidi Xhoxhaj';
  let i = 0;
  const type = () => {
    if (i < name.length) {
      text.textContent = name.slice(0, ++i);
      setTimeout(type, 62);
    } else {
      dot.textContent = '.';
    }
  };
  setTimeout(type, 80);
  setTimeout(() => root.classList.remove('intro'), 1950);
})();
