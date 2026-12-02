// Apply the saved theme before the page paints, including on the sign-in screen.
(() => {
  const key = 'elvora-intern-theme';
  const system = window.matchMedia('(prefers-color-scheme: light)');
  let preference;
  try { preference = localStorage.getItem(key); } catch (_) { /* Storage may be disabled. */ }
  const valid = value => value === 'light' || value === 'dark';
  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.textContent = theme === 'light' ? '☾ Dark mode' : '☀ Light mode';
      button.setAttribute('aria-label', `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`);
    });
    document.querySelectorAll('.intern-auth-logo, .course-brand-logo').forEach(logo => {
      logo.src = `assets/images/elvora-logo-${theme === 'light' ? 'dark' : 'white'}.png`;
    });
  }
  apply(valid(preference) ? preference : system.matches ? 'light' : 'dark');
  document.addEventListener('DOMContentLoaded', () => {
    apply(document.documentElement.dataset.theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.addEventListener('click', () => {
        preference = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        apply(preference);
        try { localStorage.setItem(key, preference); } catch (_) { /* Keep the theme for this visit. */ }
      });
    });
  });
  system.addEventListener('change', () => {
    if (!valid(preference)) apply(system.matches ? 'light' : 'dark');
  });
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    preference = event.newValue;
    apply(valid(preference) ? preference : system.matches ? 'light' : 'dark');
  });
})();
