'use strict';
/* Theme is presentation-only: never writes notification or character storage. */
(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  let manual = false;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle';
  button.setAttribute('aria-label', '야간 모드');
  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>';
  const moon = '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/><path d="M18 3v4m-2-2h4"/>';
  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', String(dark));
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${dark ? moon : sun}</svg><span>${dark ? '밤' : '낮'}</span>`;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#211d25' : '#fffaf0';
  }
  button.addEventListener('click', () => { manual = true; apply(root.dataset.theme !== 'dark'); });
  media.addEventListener('change', event => { if (!manual) apply(event.matches); });
  const nav = document.querySelector('.site-nav');
  const editor = document.querySelector('main > header');
  if (nav) nav.append(button);
  else if (editor) editor.prepend(button);
  apply(media.matches);
})();
