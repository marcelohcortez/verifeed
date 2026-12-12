// Applies the saved theme before the app renders, to avoid a flash of the light theme.
(function () {
  try {
    if (localStorage.getItem('verifeed_theme') === 'dark') document.documentElement.classList.add('dark');
  } catch (e) {}
})();
